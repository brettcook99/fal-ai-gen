const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { fork } = require("node:child_process");
const { parse } = require("node:url");
const { app, BrowserWindow, shell } = require("electron");

const host = "127.0.0.1";
const devServerUrl =
  process.env.ELECTRON_RENDERER_URL?.trim() || "http://127.0.0.1:3000";
const desktopPathname = "/app";

let isQuitting = false;
let mainWindow;
let nextServerProcess;
let nextServerUrl;

function getStandaloneDir() {
  if (app.isPackaged) {
    return path.join(
      process.resourcesPath,
      "app.asar.unpacked",
      ".next",
      "standalone",
    );
  }

  return path.join(app.getAppPath(), ".next", "standalone");
}

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();

    server.unref();
    server.once("error", reject);
    server.listen(0, host, () => {
      const address = server.address();

      if (!address || typeof address === "string") {
        server.close();
        reject(
          new Error(
            "Unable to determine an open local port for the desktop server.",
          ),
        );
        return;
      }

      const { port } = address;

      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(port);
      });
    });
  });
}

function waitForServer(url, childProcess, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;

  return new Promise((resolve, reject) => {
    const attempt = () => {
      if (childProcess.exitCode !== null) {
        reject(
          new Error(
            `Packaged Next.js server exited before becoming ready at ${url}.`,
          ),
        );
        return;
      }

      const request = http.get(url, (response) => {
        response.resume();

        if (response.statusCode && response.statusCode < 500) {
          resolve();
          return;
        }

        if (Date.now() >= deadline) {
          reject(new Error(`Desktop server did not become ready at ${url}.`));
          return;
        }

        setTimeout(attempt, 200);
      });

      request.on("error", () => {
        if (Date.now() >= deadline) {
          reject(new Error(`Desktop server did not become ready at ${url}.`));
          return;
        }

        setTimeout(attempt, 200);
      });
    };

    attempt();
  });
}

function stopNextServer() {
  if (!nextServerProcess) {
    nextServerUrl = undefined;
    return Promise.resolve();
  }

  const childProcess = nextServerProcess;

  nextServerProcess = undefined;
  nextServerUrl = undefined;

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      resolve();
    }, 5000);

    const cleanup = () => {
      clearTimeout(timeout);
      childProcess.removeListener("exit", onExit);
      childProcess.removeListener("error", onError);
    };

    const onExit = () => {
      cleanup();
      resolve();
    };

    const onError = (error) => {
      cleanup();
      reject(error);
    };

    childProcess.once("exit", onExit);
    childProcess.once("error", onError);

    if (childProcess.exitCode !== null) {
      onExit();
      return;
    }

    try {
      childProcess.kill();
    } catch (error) {
      onError(error);
    }
  });
}

async function startNextServer() {
  if (!app.isPackaged) {
    return devServerUrl;
  }

  if (nextServerUrl) {
    return nextServerUrl;
  }

  const standaloneDir = getStandaloneDir();
  const serverEntry = path.join(standaloneDir, "server.js");

  if (!fs.existsSync(serverEntry)) {
    throw new Error(`Missing packaged Next.js server entry: ${serverEntry}`);
  }

  const port = await getAvailablePort();
  const childProcess = fork(serverEntry, [], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      NODE_ENV: "production",
      HOSTNAME: host,
      PORT: String(port),
    },
    stdio: "ignore",
    windowsHide: true,
  });

  childProcess.on("exit", () => {
    if (nextServerProcess === childProcess) {
      nextServerProcess = undefined;
      nextServerUrl = undefined;
    }
  });

  nextServerProcess = childProcess;
  nextServerUrl = `http://${host}:${port}`;

  try {
    await waitForServer(nextServerUrl, childProcess);
  } catch (error) {
    await stopNextServer().catch(() => undefined);
    throw error;
  }

  return nextServerUrl;
}

function resolveDesktopUrl(baseUrl) {
  return new URL(desktopPathname, `${baseUrl}/`).toString();
}

async function createMainWindow() {
  const startUrl = resolveDesktopUrl(await startNextServer());

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1200,
    minHeight: 720,
    backgroundColor: "#09090b",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs"),
      sandbox: false,
    },
  });

  mainWindow.on("closed", () => {
    mainWindow = undefined;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const { protocol } = parse(url);

    if (protocol === "http:" || protocol === "https:") {
      void shell.openExternal(url);
    }

    return { action: "deny" };
  });

  await mainWindow.loadURL(startUrl);

  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools({ mode: "detach" });
  }
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) {
      return;
    }

    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }

    mainWindow.focus();
  });

  app.whenReady().then(createMainWindow).catch((error) => {
    console.error("Failed to launch desktop shell", error);
    app.quit();
  });
}

app.on("before-quit", (event) => {
  if (isQuitting || !nextServerProcess) {
    return;
  }

  event.preventDefault();
  isQuitting = true;

  void stopNextServer()
    .catch((error) => {
      console.error("Failed to stop packaged Next.js server", error);
    })
    .finally(() => {
      app.exit(0);
    });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    void createMainWindow();
  }
});