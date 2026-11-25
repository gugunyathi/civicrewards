import { useEffect, useState } from "react";

export type DirectoryThemeMode = "light" | "dark";

const STORAGE_KEY = "civicrewards_councillor_theme";

export function useDirectoryTheme() {
  const [theme, setTheme] = useState<DirectoryThemeMode>("light");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setTheme(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = (next?: DirectoryThemeMode) => {
    setTheme((prev) => {
      const resolved = next ?? (prev === "light" ? "dark" : "light");
      try {
        window.localStorage.setItem(STORAGE_KEY, resolved);
      } catch {
        // ignore storage errors
      }
      return resolved;
    });
  };

  return { theme, setTheme: toggleTheme, isDark: theme === "dark" };
}
