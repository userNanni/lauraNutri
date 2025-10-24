import * as React from "react";

type Theme = "dark" | "light" | "system";

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeProviderContext = React.createContext<
  ThemeProviderState | undefined
>(undefined);

const isBrowser = typeof window !== "undefined";

function applyThemeToDocument(theme: Theme) {
  if (!isBrowser) return;

  const root = window.document.documentElement;
  root.classList.remove("light", "dark");

  if (theme === "system") {
    const prefersDark = window.matchMedia?.(
      "(prefers-color-scheme: dark)"
    ).matches;
    root.classList.add(prefersDark ? "dark" : "light");
  } else {
    root.classList.add(theme);
  }
}

export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "vite-ui-theme",
}: ThemeProviderProps) {
  // Não toque em localStorage no SSR
  const [theme, setThemeState] = React.useState<Theme>(defaultTheme);

  // Carrega tema salvo no cliente após montar
  React.useEffect(() => {
    if (!isBrowser) return;
    const stored = window.localStorage.getItem(storageKey) as Theme | null;
    if (stored) {
      setThemeState(stored);
      applyThemeToDocument(stored);
    } else {
      applyThemeToDocument(defaultTheme);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // Se o tema for "system", reaja a mudanças do sistema
  React.useEffect(() => {
    if (!isBrowser) return;

    applyThemeToDocument(theme);

    if (theme !== "system") return;

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyThemeToDocument("system");
    mql.addEventListener?.("change", handler);
    return () => mql.removeEventListener?.("change", handler);
  }, [theme]);

  const setTheme = React.useCallback(
    (next: Theme) => {
      if (isBrowser) {
        window.localStorage.setItem(storageKey, next);
      }
      setThemeState(next);
      applyThemeToDocument(next);
    },
    [storageKey]
  );

  const value: ThemeProviderState = React.useMemo(
    () => ({ theme, setTheme }),
    [theme, setTheme]
  );

  return (
    <ThemeProviderContext.Provider value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const ctx = React.useContext(ThemeProviderContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
};
