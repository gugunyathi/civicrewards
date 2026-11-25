import { useCallback, useEffect, useState } from "react";

export type DirectoryThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "civicrewards_councillor_theme";
const PREF_EVENT_NAME = "civicrewards-preference-change";

export function readPreference(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const fromLocal = window.localStorage.getItem(key);
    if (fromLocal !== null) return fromLocal;
  } catch {
    // ignore storage errors
  }
  try {
    const fromSession = window.sessionStorage.getItem(key);
    if (fromSession !== null) return fromSession;
  } catch {
    // ignore storage errors
  }
  try {
    const cookiePrefix = `${encodeURIComponent(key)}=`;
    const match = document.cookie.split("; ").find((entry) => entry.startsWith(cookiePrefix));
    if (match) {
      return decodeURIComponent(match.slice(cookiePrefix.length));
    }
  } catch {
    // ignore cookie errors
  }
  return null;
}

export function writePreference(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
  try {
    const oneYear = 60 * 60 * 24 * 365;
    const sameSite =
      window.location.protocol === "https:" ? "; SameSite=None; Secure" : "; SameSite=Lax";
    document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}; path=/; max-age=${oneYear}${sameSite}`;
  } catch {
    // ignore cookie errors
  }
  try {
    window.dispatchEvent(new CustomEvent(PREF_EVENT_NAME, { detail: { key, value } }));
  } catch {
    // ignore custom event errors
  }
}

export function usePersistedPreference<T extends string>(
  key: string,
  defaultValue: T,
  isValid?: (value: string) => value is T,
): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(defaultValue);

  useEffect(() => {
    const syncFromStorage = () => {
      const saved = readPreference(key);
      if (saved !== null && (!isValid || isValid(saved))) {
        setValue(saved as T);
      }
    };

    syncFromStorage();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === key && e.newValue !== null && (!isValid || isValid(e.newValue))) {
        setValue(e.newValue as T);
      }
    };

    const handleCustom = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string; value: string }>).detail;
      if (detail?.key === key && (!isValid || isValid(detail.value))) {
        setValue(detail.value as T);
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(PREF_EVENT_NAME, handleCustom);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(PREF_EVENT_NAME, handleCustom);
    };
  }, [key, isValid]);

  const updateValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        writePreference(key, resolved);
        return resolved;
      });
    },
    [key],
  );

  return [value, updateValue];
}

const isValidTheme = (val: string): val is DirectoryThemeMode => val === "light" || val === "dark";

export function useDirectoryTheme() {
  const [theme, setTheme] = usePersistedPreference<DirectoryThemeMode>(
    THEME_STORAGE_KEY,
    "light",
    isValidTheme,
  );

  const toggleTheme = useCallback(
    (next?: DirectoryThemeMode) => {
      setTheme((prev) => next ?? (prev === "light" ? "dark" : "light"));
    },
    [setTheme],
  );

  return { theme, setTheme: toggleTheme, isDark: theme === "dark" };
}
