import Link from "next/link";
import ThemeToggleButton from "./ui/ThemeToggleButton";
import { FaInstagram, FaFacebookF, FaXTwitter, FaLinkedinIn } from "react-icons/fa6";

const SOCIAL_LINKS = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/mygrouptrip",
    icon: FaInstagram,
    hoverClass: "hover:text-[#E4405F] hover:border-[#E4405F]/40 hover:bg-[#E4405F]/10",
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/MyGroupTripOfficial/",
    icon: FaFacebookF,
    hoverClass: "hover:text-[#1877F2] hover:border-[#1877F2]/40 hover:bg-[#1877F2]/10",
  },
  {
    name: "X (Twitter)",
    href: "https://twitter.com/mygrouptrip",
    icon: FaXTwitter,
    hoverClass: "hover:text-foreground hover:border-foreground/40 hover:bg-foreground/10",
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/company/mygrouptrip",
    icon: FaLinkedinIn,
    hoverClass: "hover:text-[#0A66C2] hover:border-[#0A66C2]/40 hover:bg-[#0A66C2]/10",
  },
];

/**
 * Site footer with social links and dark-mode toggle.
 * Used inside authenticated app shell (AppLayout) and public pages.
 */
export default function AppFooter({ variant = "app", className }) {
  const footerClasses =
    "border-t border-border bg-[#FAF7F2] dark:bg-[#0B1220] text-muted-foreground text-sm";

  return (
    <footer
      data-testid="app-footer"
      className={`${footerClasses} ${className || ""}`}
    >
      <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline opacity-70">© 2026 · Many paths. One journey.</span>
          <span className="hidden md:inline opacity-40">|</span>
          <Link href="/blog" className="hover:text-primary transition-colors text-xs font-semibold text-foreground/80 dark:text-white/80">
            Travel Guides &amp; Blog
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {SOCIAL_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.name}
                  title={item.name}
                  className={`w-8 h-8 rounded-full border border-border bg-background/80 flex items-center justify-center text-muted-foreground transition-all duration-200 hover:scale-110 shadow-xs ${item.hoverClass}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </a>
              );
            })}
          </div>

          <ThemeToggleButton />
        </div>
      </div>
    </footer>
  );
}
