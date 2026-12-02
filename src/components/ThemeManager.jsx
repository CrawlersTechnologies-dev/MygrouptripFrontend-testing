import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { setTheme } from "@/store/slices/authSlice";
import { api } from "@/lib/api";

/**
 * Applies the current theme ("light" | "dark" | "system") to <html>.
 * Listens to OS preference for "system" mode.
 * Mount this once near the top of the app tree.
 */
/**
 * Customer pages follow the white Option B design (meeting notes: "white as the
 * primary background"), so they always render light. Dark mode still applies to
 * the admin portal and the trip workspace, which keep their own dark styling.
 */
export function allowsDarkMode(pathname = "") {
  return pathname.startsWith("/admin") || /^\/(?:app|user)\/trips\/(?!new$)[^/]+$/.test(pathname);
}

export default function ThemeManager() {
  const theme = useSelector((s) => s.auth.theme);
  const pathname = usePathname() || "";
  const darkAllowed = allowsDarkMode(pathname);

  useEffect(() => {
    const root = document.documentElement;

    const apply = () => {
      if (!darkAllowed) {
        root.classList.remove("dark");
        root.setAttribute("data-theme", "light");
        return;
      }
      let resolved = theme;
      if (theme === "system" || !theme) {
        resolved = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark" : "light";
      }
      if (resolved === "dark") root.classList.add("dark");
      else root.classList.remove("dark");
      root.setAttribute("data-theme", resolved);
    };

    apply();

    let mql;
    if (darkAllowed && (theme === "system" || !theme)) {
      mql = window.matchMedia("(prefers-color-scheme: dark)");
      const listener = () => apply();
      try { mql.addEventListener("change", listener); }
      catch { mql.addListener(listener); }
      return () => {
        try { mql.removeEventListener("change", listener); }
        catch { mql.removeListener(listener); }
      };
    }
  }, [theme, darkAllowed]);

  return null;
}

/**
 * Hook to toggle the theme. Persists to backend if user is logged in.
 */
export function useThemeToggle() {
  const dispatch = useDispatch();
  const theme = useSelector((s) => s.auth.theme);
  const user = useSelector((s) => s.auth.user);

  const toggle = async () => {
    // Resolve the current visual theme (system -> resolve)
    let current = theme;
    if (current === "system") {
      current = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark" : "light";
    }
    const next = current === "dark" ? "light" : "dark";
    dispatch(setTheme(next));
    if (user) {
      try { await api.put("/profile/theme", { theme: next }); } catch { }
    }
  };

  const setExplicit = async (next) => {
    dispatch(setTheme(next));
    if (user) {
      try { await api.put("/profile/theme", { theme: next }); } catch { }
    }
  };

  return { theme, toggle, setTheme: setExplicit };
}
