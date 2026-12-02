import { MapPin, MessageCircle, Truck, Siren } from "lucide-react";
import LOGO from "./ui/Logo";

const SIDE_FEATURES = [
  { icon: MapPin, label: "Live tracking" },
  { icon: MessageCircle, label: "Group chat" },
  { icon: Truck, label: "Convoy mode" },
  { icon: Siren, label: "SOS alerts" },
];

const PHOTO = "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1400&q=75";

/**
 * Shared shell for the standalone auth pages (forgot password, OTP, reset).
 * Option B: a full-height destination photo on the left (desktop), the form on the right.
 */
export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-white font-sans text-slate-900">
      <div className="relative hidden overflow-hidden bg-slate-800 lg:flex lg:w-[45%]">
        <img src={PHOTO} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-slate-900/30" aria-hidden="true" />
        <div className="relative z-10 flex w-full flex-col justify-between p-12 text-white">
          <span className="self-start rounded-2xl bg-white/95 px-3 py-2"><LOGO /></span>
          <div>
            <h2 className="text-5xl font-extrabold leading-[1.02] tracking-[-0.03em]">
              Travel together.<br />
              <span className="text-[#FF8A5C]">Arrive together.</span>
            </h2>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-slate-200">
              One trip room with live map, convoy mode, group chat, SOS alerts and expense split.
            </p>
            <div className="mt-8 grid max-w-sm grid-cols-2 gap-3">
              {SIDE_FEATURES.map((f) => (
                <div key={f.label} className="flex items-center gap-2.5 rounded-xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-md">
                  <f.icon className="h-4 w-4 shrink-0 text-[#FF8A5C]" aria-hidden="true" />
                  <span className="text-sm font-semibold">{f.label}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-300">© {new Date().getFullYear()} MyGroupTrip</p>
        </div>
      </div>
      {children}
    </div>
  );
}
