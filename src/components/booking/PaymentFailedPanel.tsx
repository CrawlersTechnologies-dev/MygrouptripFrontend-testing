"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { X } from "lucide-react";
import paymentFailedAnimation from "./paymentFailedAnimation";

const Lottie = dynamic(() => import("lottie-react"), { ssr: false, loading: () => <StaticBadge /> });

function StaticBadge() {
  return (
    <span className="w-full h-full flex items-center justify-center">
      <span className="w-[58%] h-[58%] rounded-full bg-red-500 text-white flex items-center justify-center ring-[10px] ring-red-500/15">
        <X className="w-1/2 h-1/2" strokeWidth={3} />
      </span>
    </span>
  );
}

interface PaymentFailedPanelProps {
  title: string;
  message: string;
}

export default function PaymentFailedPanel({ title, message }: PaymentFailedPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    const timer = window.setTimeout(() => setVisible(false), 3000);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  if (!visible) return null;

  return (
    <div
      ref={panelRef}
      role="alert"
      className="p-5 sm:p-6 rounded-3xl border border-red-200 dark:border-red-500/30 bg-gradient-to-b from-red-50 to-card dark:from-red-500/10 text-center flex flex-col items-center gap-2"
    >
      <div className="w-28 h-28 -mt-2" aria-hidden="true">
        {reducedMotion ? <StaticBadge /> : <Lottie animationData={paymentFailedAnimation} loop={false} />}
      </div>
      <h2 className="text-lg font-bold font-display text-foreground">{title}</h2>
      <p className="text-sm text-muted-foreground max-w-md">{message}</p>
    </div>
  );
}
