import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, X, Share2 } from "lucide-react";

// Detect iOS (no beforeinstallprompt support — needs ShareAdd to Home Screen)
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [show, setShow] = useState(false);
  const [showIos, setShowIos] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    if (sessionStorage.getItem("mgt_install_dismissed")) return;

    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    // iOS fallback: show the manual install hint after 8s on first session
    if (isIOS()) {
      const t = setTimeout(() => setShowIos(true), 8000);
      return () => { window.removeEventListener("beforeinstallprompt", onPrompt); clearTimeout(t); };
    }

    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    const choice = await deferred.userChoice;
    setShow(false);
    setDeferred(null);
    if (choice.outcome !== "accepted") sessionStorage.setItem("mgt_install_dismissed", "1");
  };

  const dismiss = () => {
    setShow(false); setShowIos(false);
    sessionStorage.setItem("mgt_install_dismissed", "1");
  };

  if (show) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9000] max-w-md w-[calc(100%-2rem)] glass rounded-xl p-4 flex items-center gap-3 shadow-2xl" data-testid="install-prompt">
        <div className="w-11 h-11 rounded-lg bg-[#002FA7] flex items-center justify-center text-white font-display font-black tracking-tighter flex-shrink-0">M</div>
        <div className="flex-1 min-w-0">
          <div className="font-display font-bold tracking-tight text-sm">Install MyGroupTrip</div>
          <div className="text-xs text-muted-foreground">Faster launch · works offline · home-screen icon</div>
        </div>
        <Button size="sm" onClick={install} className="bg-[#002FA7] hover:bg-[#001f6e] text-white" data-testid="install-btn">
          <Download className="w-4 h-4 mr-1" /> Install
        </Button>
        <button onClick={dismiss} className="text-muted-foreground hover:text-foreground" data-testid="install-dismiss"><X className="w-4 h-4" /></button>
      </div>
    );
  }

  if (showIos) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9000] max-w-md w-[calc(100%-2rem)] glass rounded-xl p-4 shadow-2xl" data-testid="install-prompt-ios">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#002FA7] flex items-center justify-center text-white font-display font-black tracking-tighter flex-shrink-0">M</div>
          <div className="flex-1 min-w-0">
            <div className="font-display font-bold tracking-tight text-sm">Add MyGroupTrip to your home screen</div>
            <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              Tap <Share2 className="inline w-3.5 h-3.5 mx-0.5" /> then <span className="font-semibold">Add to Home Screen</span>
            </div>
          </div>
          <button onClick={dismiss} className="text-muted-foreground"><X className="w-4 h-4" /></button>
        </div>
      </div>
    );
  }

  return null;
}
