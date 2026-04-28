const fs = require("node:fs");
const path = require("node:path");

const projectRoot = process.cwd();
const nextDir = path.join(projectRoot, ".next");
const standaloneDir = path.join(nextDir, "standalone");
const standaloneNextDir = path.join(standaloneDir, ".next");
const staticSourceDir = path.join(nextDir, "static");
const staticTargetDir = path.join(standaloneNextDir, "static");
const publicSourceDir = path.join(projectRoot, "public");
const publicTargetDir = path.join(standaloneDir, "public");

function copyDirectory(sourceDir, targetDir) {
  if (!fs.existsSync(sourceDir)) {
    return;
  }

  fs.rmSync(targetDir, { force: true, recursive: true });
  fs.mkdirSync(path.dirname(targetDir), { recursive: true });
  fs.cpSync(sourceDir, targetDir, { recursive: true });
}

if (!fs.existsSync(standaloneDir)) {
  throw new Error("Missing .next/standalone. Run `npm run build` before preparing the desktop runtime.");
}

copyDirectory(staticSourceDir, staticTargetDir);
copyDirectory(publicSourceDir, publicTargetDir);

console.log("Prepared desktop standalone runtime.");