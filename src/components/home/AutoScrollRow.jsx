import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/*
 * One-row card carousel for the homepage. Moves one card every few seconds,
 * loops back to the start at the end, and pauses while the pointer, keyboard
 * focus or a finger is on it. Arrows for manual control. No autoplay when every
 * card already fits, or when the visitor prefers reduced motion.
 */
export default function AutoScrollRow({ children, interval = 3500, label = "Cards" }) {
  const ref = useRef(null);
  const [paused, setPaused] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const items = React.Children.toArray(children);

  const measure = useCallback(() => {
    const el = ref.current;
    if (el) setOverflowing(el.scrollWidth > el.clientWidth + 4);
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, items.length]);

  const step = useCallback((dir) => {
    const el = ref.current;
    if (!el) return;
    const cards = [...el.children];
    if (cards.length === 0) return;
    const pad = parseFloat(getComputedStyle(el).paddingLeft || "0") || 0;
    const base = el.getBoundingClientRect().left + pad;
    // Card positions relative to the scroll start, so every stop lands on a card edge.
    const lefts = cards.map((c) => c.getBoundingClientRect().left - base + el.scrollLeft);
    const max = el.scrollWidth - el.clientWidth;
    const cur = el.scrollLeft;
    let target;
    if (dir > 0) {
      target = cur >= max - 4 ? 0 : lefts.find((x) => x > cur + 4);
      if (target === undefined) target = 0;
    } else {
      const prev = [...lefts].reverse().find((x) => x < cur - 4);
      target = cur <= 4 ? max : prev ?? 0;
    }
    el.scrollTo({ left: Math.min(target, max), behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (paused || !overflowing) return undefined;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") step(1);
    }, interval);
    return () => clearInterval(id);
  }, [paused, overflowing, interval, step]);

  return (
    <div
      className="group/row relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setTimeout(() => setPaused(false), 4000)}
    >
      <div
        ref={ref}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-3 pt-1 [scrollbar-width:none] sm:mx-0 sm:gap-5 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((child, i) => (
          <div
            key={child.key ?? i}
            className="w-[84%] shrink-0 snap-start sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-60px)/4)]"
          >
            {child}
          </div>
        ))}
      </div>
      {overflowing && (
        <>
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous"
            className="absolute -left-4 top-[34%] z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-md transition-opacity hover:bg-slate-50 sm:flex lg:opacity-0 lg:group-hover/row:opacity-100"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next"
            className="absolute -right-4 top-[34%] z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-md transition-opacity hover:bg-slate-50 sm:flex lg:opacity-0 lg:group-hover/row:opacity-100"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
