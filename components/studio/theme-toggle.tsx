"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { themeStorageKey } from "@/lib/theme";

function toggleTheme() {
  const root = document.documentElement;
  const theme = getComputedStyle(root).colorScheme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;

  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // The theme still applies for this page when storage is unavailable.
  }
}

export function ThemeToggle() {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-lg"
      className="text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      title="Toggle color theme"
      onClick={toggleTheme}
    >
      <span className="dark:hidden">
        <Moon aria-hidden="true" />
        <span className="sr-only">Switch to dark mode</span>
      </span>
      <span className="hidden dark:block">
        <Sun aria-hidden="true" />
        <span className="sr-only">Switch to light mode</span>
      </span>
    </Button>
  );
}
