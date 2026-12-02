import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Star, ChevronLeft, ChevronRight, X, MessageSquareHeart, Quote } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

/*
 * "What travellers say" (client feedback, 2 Dec). Shows only feedback an admin has
 * approved (GET /api/feedback/public). Logged-in travellers can submit their own;
 * it appears after review. No made-up testimonials.
 */

const TRIP_TYPES = [
  { id: "tour_package", label: "Tour package" },
  { id: "community_trip", label: "Community trip" },
  { id: "event", label: "Event" },
  { id: "adventure", label: "Adventure" },
  { id: "general", label: "Using the site" },
];
const TYPE_LABEL = Object.fromEntries(TRIP_TYPES.map((t) => [t.id, t.label]));

function Stars({ value, size = "h-4 w-4" }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= value ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}`} aria-hidden="true" />
      ))}
    </span>
  );
}

function FeedbackModal({ open, onClose, onDone }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [type, setType] = useState("tour_package");
  const [city, setCity] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const firstRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    firstRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!rating) return setError("Please choose a star rating.");
    if (comment.trim().length < 20) return setError("Please write at least 20 characters.");
    setSaving(true);
    try {
      await api.post("/feedback", { rating, trip_type: type, city: city.trim() || null, comment: comment.trim() });
      toast.success("Thanks! Your feedback will appear once our team reviews it.");
      setRating(0);
      setComment("");
      setCity("");
      onDone?.();
      onClose();
    } catch (err) {
      setError(formatApiError(err) || "Couldn't send your feedback. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fb-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl animate-[popIn_220ms_cubic-bezier(.2,.8,.2,1)] sm:rounded-3xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 id="fb-title" className="text-xl font-extrabold text-slate-900">Share your experience</h3>
            <p className="mt-1 text-sm text-slate-600">Your feedback helps other travellers. It shows on the site after a quick review.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-extrabold text-slate-900">Your rating</legend>
          <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                ref={n === 1 ? firstRef : undefined}
                type="button"
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                aria-pressed={rating === n}
                onMouseEnter={() => setHover(n)}
                onClick={() => setRating(n)}
                className="grid h-11 w-11 place-items-center rounded-xl transition-transform hover:scale-110"
              >
                <Star className={`h-8 w-8 transition-colors ${(hover || rating) >= n ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-300"}`} aria-hidden="true" />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-extrabold text-slate-900">What was it about?</legend>
          <div className="flex flex-wrap gap-2">
            {TRIP_TYPES.map((t) => (
              <button key={t.id} type="button" aria-pressed={type === t.id} onClick={() => setType(t.id)} className={`rounded-full border px-3.5 py-2 text-sm font-bold transition-colors ${type === t.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-700 hover:border-slate-400"}`}>
                {t.label}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-extrabold text-slate-900">Your city <span className="font-medium text-slate-500">(optional)</span></span>
          <input value={city} maxLength={60} onChange={(e) => setCity(e.target.value)} className="h-12 w-full rounded-xl border border-slate-300 px-3 text-base outline-none focus:border-[#FF5A2C] focus:ring-2 focus:ring-orange-100" placeholder="e.g. Bengaluru" />
        </label>

        <label className="mb-2 block">
          <span className="mb-1.5 block text-sm font-extrabold text-slate-900">Your feedback</span>
          <textarea value={comment} maxLength={600} onChange={(e) => setComment(e.target.value)} rows={5} className="w-full rounded-xl border border-slate-300 p-3 text-base outline-none focus:border-[#FF5A2C] focus:ring-2 focus:ring-orange-100" placeholder="What did you like? What could be better?" />
          <span className="mt-1 block text-right text-xs font-semibold text-slate-500">{comment.trim().length}/600 · at least 20</span>
        </label>

        {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}

        <button type="submit" disabled={saving} className="flex h-12 w-full items-center justify-center rounded-2xl bg-[#FF5A2C] font-extrabold text-white hover:bg-[#E8481C] disabled:opacity-60">
          {saving ? "Sending…" : "Send feedback"}
        </button>
      </form>
    </div>,
    document.body
  );
}

export default function FeedbackSection() {
  const { user, openAuthModal } = useAuth();
  const [data, setData] = useState({ items: [], average_rating: null, count: 0 });
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const scroller = useRef(null);

  const load = useCallback(() => {
    api
      .get("/feedback/public", { params: { limit: 12 } })
      .then((res) => setData(res.data || { items: [] }))
      .catch(() => setData({ items: [], average_rating: null, count: 0 }))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const share = () => {
    if (user) setOpen(true);
    else openAuthModal({ intent: "LOGIN", onComplete: () => setOpen(true) });
  };
  const scrollBy = (dir) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.9, 760), behavior: "smooth" });
  };

  const items = data.items || [];
  return (
    <section aria-labelledby="home-feedback" className="bg-gradient-to-b from-white to-orange-50/60">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="home-feedback" className="text-[28px] font-extrabold leading-[1.1] tracking-[-0.02em] text-slate-900 sm:text-[36px]">What travellers say</h2>
            {data.count > 0 && data.average_rating ? (
              <p className="mt-2 flex items-center gap-2 text-base text-slate-600">
                <Stars value={Math.round(data.average_rating)} />
                <strong className="text-slate-900">{data.average_rating.toFixed(1)}</strong> from {data.count} reviewed {data.count === 1 ? "traveller" : "travellers"}
              </p>
            ) : (
              <p className="mt-1.5 text-base text-slate-600">Real feedback from people who travelled with MyGroupTrip.</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 2 && (
              <>
                <button type="button" onClick={() => scrollBy(-1)} aria-label="Previous feedback" className="hidden h-11 w-11 place-items-center rounded-full border border-slate-300 bg-white text-slate-700 hover:border-slate-900 sm:grid">
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => scrollBy(1)} aria-label="Next feedback" className="hidden h-11 w-11 place-items-center rounded-full border border-slate-300 bg-white text-slate-700 hover:border-slate-900 sm:grid">
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
            <button type="button" onClick={share} className="flex h-11 items-center gap-2 rounded-full bg-slate-900 px-5 text-sm font-extrabold text-white hover:bg-slate-800">
              <MessageSquareHeart className="h-4 w-4" aria-hidden="true" /> Share your feedback
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-52 animate-pulse rounded-3xl bg-white" />)}</div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-orange-200 bg-white px-6 py-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-[#FF5A2C]"><Quote className="h-7 w-7" aria-hidden="true" /></span>
            <p className="text-lg font-extrabold text-slate-900">Be the first to share your experience</p>
            <p className="max-w-md text-slate-600">Travelled with us, joined a community trip or went to an event? Tell others how it went.</p>
            <button type="button" onClick={share} className="mt-1 rounded-xl bg-[#FF5A2C] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#E8481C]">Share your feedback</button>
          </div>
        ) : (
          <div ref={scroller} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {items.map((f) => (
              <figure key={f.feedback_id} className="flex w-[85%] shrink-0 snap-start flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.06)] sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]">
                <div className="flex items-center justify-between">
                  <Stars value={f.rating} />
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{TYPE_LABEL[f.trip_type] || "MyGroupTrip"}</span>
                </div>
                <blockquote className="flex-1 text-[15px] leading-relaxed text-slate-700">“{f.comment}”</blockquote>
                <figcaption className="flex items-center gap-3 border-t border-slate-100 pt-4">
                  {f.user_pic ? (
                    <img src={f.user_pic} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-orange-100 font-extrabold text-[#C2410C]">{(f.user_name || "T").charAt(0)}</span>
                  )}
                  <span className="flex flex-col">
                    <span className="text-sm font-extrabold text-slate-900">{f.user_name}</span>
                    <span className="text-xs font-medium text-slate-500">
                      {[f.city, new Date(f.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
      <FeedbackModal open={open} onClose={() => setOpen(false)} onDone={load} />
    </section>
  );
}
