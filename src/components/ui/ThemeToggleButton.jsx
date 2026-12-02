import { useSelector } from "react-redux";
import { Sun, Moon } from "lucide-react";
import { useThemeToggle } from "@/components/ThemeManager";

/**
 * Site footer with a dark-mode toggle.
 * Used inside authenticated app shell (AppLayout) and public pages.
 */
export default function ThemeToggleButton({ variant = "app" }) {
    const { theme, toggle } = useThemeToggle();
    const resolved = theme === "system"
        ? (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : theme;
    const isDark = resolved === "dark";

    const isLanding = variant === "landing";

    return (


        <button
            type="button"
            onClick={toggle}
            data-testid="dark-mode-toggle"
            aria-label="Toggle dark mode"
            className={
                "inline-flex items-center gap-2 px-3 py-1.5 rounded-full border transition-colors " +
                (isLanding
                    ? "border-white/20 hover:bg-white/10 text-white"
                    : "border-border hover:bg-muted text-foreground")
            }
        >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="text-xs font-semibold tracking-wide">
                {isDark ? "Light mode" : "Dark mode"}
            </span>
        </button>
    );
}
