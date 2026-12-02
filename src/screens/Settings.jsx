import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import useFeatureVisibility from "@/hooks/useFeatureVisibility";
import { useAuth } from "@/contexts/AuthContext";
import { Moon, Sun, User, SlidersHorizontal, Trash2 } from "lucide-react";

import { DeleteAccountModal } from "@/components/account/DeleteAccountModal";
import AccountShell from "@/components/account/AccountShell";

export default function Settings() {
  const { logout } = useAuth();
  const { allFeatures, isHidden, toggle } = useFeatureVisibility();

  const isDark = document.documentElement.classList.contains("dark");
  const [darkTheme, setDarkTheme] = useState(isDark);

  // Account Deletion State
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const toggleTheme = () => {
    const nextTheme = !darkTheme;
    setDarkTheme(nextTheme);
    if (nextTheme) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  return (
    <AccountShell title="Settings" description="Trip features, display theme and account controls.">
    <div className="space-y-6">
      {/* Feature Visibility Customization Card */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground px-1 mb-2">
          <SlidersHorizontal className="w-3.5 h-3.5" /> Trip Feature Visibility
        </div>
        <Card className="border-border shadow-none divide-y divide-border overflow-hidden">
          {allFeatures.map((f) => {
            const hidden = isHidden(f.id);
            return (
              <div
                key={f.id}
                className="flex items-center justify-between p-4 min-h-[52px]"
                data-testid={`settings-feature-${f.id}`}
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${hidden ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>
                    <f.icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className={`text-sm font-semibold block truncate ${hidden ? "text-muted-foreground line-through opacity-70" : "text-foreground"}`}>
                      {f.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      {hidden ? "Hidden from trip navigation" : "Visible in trip features menu"}
                    </span>
                  </div>
                </div>
                <Switch
                  checked={!hidden}
                  onCheckedChange={() => toggle(f.id)}
                  data-testid={`settings-feature-${f.id}-toggle`}
                  aria-label={`Show ${f.name} in Features menu`}
                />
              </div>
            );
          })}
        </Card>
      </div>

      {/* Appearance & Theme Section */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground px-1 mb-2">
          {darkTheme ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />} Display Theme
        </div>
        <Card className="p-4 border-border shadow-none flex items-center justify-between min-h-[52px]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent text-foreground flex items-center justify-center shrink-0">
              {darkTheme ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-sm font-semibold">Theme Mode</div>
              <div className="text-xs text-muted-foreground">
                {darkTheme ? "Dark mode active" : "Light mode active"}
              </div>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            className="font-semibold text-xs h-9 px-3"
            data-testid="settings-theme-toggle"
          >
            {darkTheme ? "Enable Light Mode" : "Enable Dark Mode"}
          </Button>
        </Card>
      </div>

      {/* Account */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground px-1 mb-2">
          <User className="w-3.5 h-3.5" /> Account
        </div>
        <Card className="border-border shadow-none divide-y divide-border overflow-hidden">
          {/* Delete Account */}
          <div className="p-4 flex items-center justify-between min-h-[52px]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground">Delete Account</div>
                <div className="text-xs text-muted-foreground">
                  Request permanent deletion of your account and data
                </div>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowDeleteModal(true)}
              className="font-bold text-xs h-9 px-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              data-testid="settings-delete-account-btn"
            >
              Delete
            </Button>
          </div>
        </Card>
      </div>

      <DeleteAccountModal
        open={showDeleteModal}
        onOpenChange={setShowDeleteModal}
        onDeactivationComplete={() => logout("/")}
      />
    </div>
    </AccountShell>
  );
}