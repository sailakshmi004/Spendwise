"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

/**
 * Toggles between light and dark.
 *
 * The label is static and the current theme is read from the DOM at click time.
 * Anything derived from `useTheme()` during render would differ between the
 * server (no theme) and the client (stored theme) and cause a hydration
 * mismatch. The icons are CSS-driven for the same reason.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { setTheme } = useTheme();

  function toggleTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "light" : "dark");
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className={className}
      aria-label="Toggle colour theme"
      title="Toggle colour theme"
      onClick={toggleTheme}
    >
      <Sun className="hidden size-4 dark:block" aria-hidden="true" />
      <Moon className="size-4 dark:hidden" aria-hidden="true" />
    </Button>
  );
}
