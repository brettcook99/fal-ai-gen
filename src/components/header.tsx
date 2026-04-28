"use client";

import { Button } from "@/components/ui/button";
import { shouldUseStoredFalKey } from "@/lib/app-config";
import { Logo } from "./logo";
import { SettingsIcon } from "lucide-react";
import { useEffect, useState } from "react";

export default function Header({
  openKeyDialog,
}: {
  openKeyDialog?: () => void;
}) {
  const [isFalKeyMissing, setIsFalKeyMissing] = useState(false);

  useEffect(() => {
    if (!shouldUseStoredFalKey) {
      setIsFalKeyMissing(false);
      return;
    }

    const syncFalKeyStatus = () => {
      setIsFalKeyMissing(!window.localStorage.getItem("falKey"));
    };

    syncFalKeyStatus();
    window.addEventListener("storage", syncFalKeyStatus);
    window.addEventListener("focus", syncFalKeyStatus);

    return () => {
      window.removeEventListener("storage", syncFalKeyStatus);
      window.removeEventListener("focus", syncFalKeyStatus);
    };
  }, []);

  return (
    <header className="px-4 py-2 flex justify-between items-center border-b border-border">
      <h1 className="text-lg font-medium">
        <Logo />
      </h1>
      <nav className="flex flex-row items-center justify-end gap-1">
        <Button variant="ghost" size="sm" asChild>
          <a href="https://fal.ai" target="_blank" rel="noopener noreferrer">
            fal.ai
          </a>
        </Button>
        <Button variant="ghost" size="sm" asChild>
          <a
            href="https://github.com/fal-ai-community/video-starter-kit"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </Button>
        {shouldUseStoredFalKey && openKeyDialog && (
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={openKeyDialog}
          >
            {isFalKeyMissing && (
              <span className="dark:bg-orange-400 bg-orange-600 w-2 h-2 rounded-full absolute top-1 right-1"></span>
            )}
            <SettingsIcon className="w-6 h-6" />
          </Button>
        )}
      </nav>
    </header>
  );
}
