import React from "react";

/* Small inline icons for the homepage: search categories, country flags, social logos. */

const CAT = {
  packages: { color: "#FF5A2C", d: <><rect x="3" y="7" width="18" height="13" rx="3" /><path d="M9 7V4h6v3M3 12h18" /></> },
  community: { color: "#6366F1", d: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><circle cx="17" cy="9" r="2.5" /><path d="M16 14c3 0 5.5 2 5.5 5" /></> },
  events: { color: "#D97706", d: <><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" /><path d="M14 6v12" strokeDasharray="2 2" /></> },
  adventures: { color: "#C026D3", d: <><path d="M4 11a8 8 0 0 1 16 0z" /><path d="M4 11l8 8 8-8M12 11v8" /></> },
  weekend: { color: "#0891B2", d: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" /></> },
  treks: { color: "#059669", d: <><path d="M2 20 9 8l4 6 3-4 6 10z" /><path d="M9 8V3l4 2-4 2" /></> },
  road: { color: "#E11D48", d: <><path d="M5 16V11l2-5h10l2 5v5" /><rect x="3" y="11" width="18" height="6" rx="2" /><circle cx="7.5" cy="17.5" r="1.5" /><circle cx="16.5" cy="17.5" r="1.5" /></> },
  holidays: { color: "#2563EB", d: <><path d="M12 22V10M12 10C10 6 6 5 3 7c3 0 6 1 9 3zM12 10c2-4 6-5 9-3-3 0-6 1-9 3z" /><path d="M6 22h12" /></> },
};

export function CategoryIcon({ name, size = 24 }) {
  const c = CAT[name] || CAT.packages;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {c.d}
    </svg>
  );
}

/** Country flags drawn as SVG (emoji flags show as letters on Windows). */
export function Flag({ code, className = "w-5 h-[14px]" }) {
  const common = { className: `${className} rounded-[3px] shrink-0 ring-1 ring-black/10`, viewBox: "0 0 30 20", "aria-hidden": "true" };
  if (code === "IN") {
    return (
      <svg {...common}>
        <rect width="30" height="20" fill="#fff" />
        <rect width="30" height="6.67" fill="#FF9933" />
        <rect y="13.33" width="30" height="6.67" fill="#138808" />
        <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth="0.7" />
        <circle cx="15" cy="10" r="0.5" fill="#000080" />
      </svg>
    );
  }
  if (code === "AE") {
    return (
      <svg {...common}>
        <rect width="30" height="20" fill="#fff" />
        <rect width="30" height="6.67" fill="#00732F" />
        <rect y="13.33" width="30" height="6.67" fill="#000" />
        <rect width="8" height="20" fill="#FF0000" />
      </svg>
    );
  }
  if (code === "SG") {
    return (
      <svg {...common}>
        <rect width="30" height="20" fill="#fff" />
        <rect width="30" height="10" fill="#EF3340" />
        <circle cx="7" cy="5" r="3" fill="#fff" />
        <circle cx="8.2" cy="5" r="3" fill="#EF3340" />
      </svg>
    );
  }
  // US
  return (
    <svg {...common}>
      <rect width="30" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#B22234" />
      ))}
      <rect width="13" height="10.77" fill="#3C3B6E" />
    </svg>
  );
}

/*
 * Colourful round category illustrations (Cleartrip-style), drawn as SVG so they stay
 * sharp at any size and need no image files.
 */
export function CategoryIllustration({ name, size = 48 }) {
  const id = `ci-${name}`;
  const common = { width: size, height: size, viewBox: "0 0 48 48", "aria-hidden": "true", className: "shrink-0 drop-shadow-[0_6px_10px_rgba(15,23,42,0.18)]" };
  if (name === "community") {
    return (
      <svg {...common}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#6D28D9" /></linearGradient></defs>
        <circle cx="24" cy="24" r="24" fill={`url(#${id})`} />
        <circle cx="15" cy="20" r="4.5" fill="#FDE68A" /><path d="M7.5 33c0-4.8 3.4-7.5 7.5-7.5s7.5 2.7 7.5 7.5z" fill="#FDE68A" />
        <circle cx="33" cy="20" r="4.5" fill="#FBCFE8" /><path d="M25.5 33c0-4.8 3.4-7.5 7.5-7.5s7.5 2.7 7.5 7.5z" fill="#FBCFE8" />
        <circle cx="24" cy="17.5" r="5.5" fill="#fff" /><path d="M14.5 35c0-6 4.2-9.3 9.5-9.3s9.5 3.3 9.5 9.3z" fill="#fff" />
      </svg>
    );
  }
  if (name === "events") {
    return (
      <svg {...common}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FDE047" /><stop offset="1" stopColor="#F59E0B" /></linearGradient></defs>
        <circle cx="24" cy="24" r="24" fill={`url(#${id})`} />
        <g transform="rotate(-14 24 24)">
          <path d="M10 16h28v5a3 3 0 0 0 0 6v5H10v-5a3 3 0 0 0 0-6z" fill="#EC4899" />
          <path d="M30 16v16" stroke="#FCE7F3" strokeWidth="1.4" strokeDasharray="2 2" />
          <path d="M20 19.5l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#FEF3C7" />
        </g>
      </svg>
    );
  }
  if (name === "adventures") {
    return (
      <svg {...common}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#67E8F9" /><stop offset="1" stopColor="#0E7490" /></linearGradient></defs>
        <circle cx="24" cy="24" r="24" fill={`url(#${id})`} />
        <path d="M2 40l13-16 8 9 6-6 17 13a24 24 0 0 1-44 0z" fill="#065F46" />
        <path d="M15 24l3.5 4-3.5-1.5-3 2z" fill="#fff" opacity=".85" />
        <path d="M12 15a12 6 0 0 1 24 0z" fill="#F97316" /><path d="M18 15a6 6 0 0 1 12 0z" fill="#FDBA74" />
        <path d="M12.5 15l11 9M35.5 15l-11 9M24 15v9" stroke="#fff" strokeWidth=".8" />
        <circle cx="24" cy="25.5" r="1.8" fill="#1E293B" />
      </svg>
    );
  }
  if (name === "weekend") {
    return (
      <svg {...common}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FDA4AF" /><stop offset="1" stopColor="#FB923C" /></linearGradient></defs>
        <circle cx="24" cy="24" r="24" fill={`url(#${id})`} />
        <circle cx="31" cy="17" r="6" fill="#FEF08A" />
        <path d="M0 33c8-3 16-3 24 0s16 3 24 0v1a24 24 0 0 1-48 0z" fill="#38BDF8" />
        <path d="M15 34V22" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M15 22c-3-3-7-3-9-1 3 0 6 .5 9 1zM15 22c3-3 7-3 9-1-3 0-6 .5-9 1zM15 22c-1-3-3-5-6-6M15 22c1-3 3-5 6-6" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" fill="#16A34A" />
      </svg>
    );
  }
  // packages
  return (
    <svg {...common}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7DD3FC" /><stop offset="1" stopColor="#2563EB" /></linearGradient></defs>
      <circle cx="24" cy="24" r="24" fill={`url(#${id})`} />
      <rect x="19" y="10.5" width="10" height="5" rx="2" fill="none" stroke="#fff" strokeWidth="2" />
      <rect x="11" y="15" width="26" height="21" rx="4" fill="#FF5A2C" />
      <rect x="11" y="15" width="26" height="6" rx="3" fill="#FF7A4D" />
      <path d="M17 15v21M31 15v21" stroke="#FFD5C7" strokeWidth="2.2" />
      <rect x="21.5" y="23" width="5" height="3" rx="1" fill="#FFF7ED" />
      <circle cx="16" cy="37.5" r="1.6" fill="#1E293B" /><circle cx="32" cy="37.5" r="1.6" fill="#1E293B" />
    </svg>
  );
}

/*
 * 3D category icons (Cleartrip-style): a soft coloured disc with a 3D object
 * sitting on it. Images are Microsoft Fluent Emoji 3D (MIT, see
 * public/images/categories/LICENSE-fluent-emoji.txt).
 */
const DISC = {
  packages: "from-sky-100 to-sky-300",
  community: "from-violet-100 to-violet-300",
  events: "from-rose-100 to-rose-300",
  adventures: "from-amber-100 to-orange-300",
  weekend: "from-cyan-100 to-teal-300",
};

export function Category3D({ name, size = 56 }) {
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br shadow-[inset_0_-4px_8px_rgba(15,23,42,0.10)] ${DISC[name] || DISC.packages}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        src={`/images/categories/${name}.png`}
        alt=""
        width={Math.round(size * 0.86)}
        height={Math.round(size * 0.86)}
        loading="eager"
        className="drop-shadow-[0_6px_8px_rgba(15,23,42,0.22)]"
        style={{ width: size * 0.86, height: size * 0.86, transform: "translateY(-6%)" }}
      />
    </span>
  );
}
