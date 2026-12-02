import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const DEFAULT_IMAGE_INTERVAL = 4000; // 4 seconds auto-play for images

export default function StoryMediaCarousel({ media = [], postId = "" }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef(null);
  const touchStartRef = useRef(0);
  const touchEndRef = useRef(0);

  const total = media.length;
  const currentItem = media[currentIndex];

  // Preload next image in sequence for instant smooth transitions
  useEffect(() => {
    if (total > 1) {
      const nextIdx = (currentIndex + 1) % total;
      const nextMedia = media[nextIdx];
      if (nextMedia && nextMedia.type !== "VIDEO" && nextMedia.url) {
        const img = new Image();
        img.src = nextMedia.url;
      }
    }
  }, [currentIndex, media, total]);

  const goToNext = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goToPrev = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (total <= 1 || isPaused) return;

    // For image slides, auto-advance after 4s
    if (currentItem?.type !== "VIDEO") {
      timerRef.current = setInterval(() => {
        goToNext();
      }, DEFAULT_IMAGE_INTERVAL);
    }
  }, [total, isPaused, currentItem, goToNext]);

  const goToSlide = (idx) => {
    setCurrentIndex(idx);
    resetTimer();
  };

  // Video ended callback — automatically advance to next slide
  const handleVideoEnded = () => {
    goToNext();
  };

  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, resetTimer]);

  // Touch swipe handling for mobile
  const handleTouchStart = (e) => {
    touchStartRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current || !touchEndRef.current) return;
    const diff = touchStartRef.current - touchEndRef.current;
    const minSwipeDistance = 40;

    if (diff > minSwipeDistance) {
      goToNext();
      resetTimer();
    } else if (diff < -minSwipeDistance) {
      goToPrev();
      resetTimer();
    }
    touchStartRef.current = 0;
    touchEndRef.current = 0;
  };

  if (!media || media.length === 0) {
    return (
      <div className="w-full h-full bg-neutral-900 flex items-center justify-center text-xs text-muted-foreground">
        No media
      </div>
    );
  }

  // 1 item — render normally, no indicator dots
  if (total === 1) {
    const item = media[0];
    return (
      <div className="relative w-full h-full bg-black overflow-hidden select-none">
        {item.type === "VIDEO" ? (
          <video
            src={item.url}
            poster={item.thumbnail}
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={item.url}
            alt=""
            className="w-full h-full object-cover"
          />
        )}
      </div>
    );
  }

  // 2+ items — Instagram-style swipeable carousel with dots & preloading
  return (
    <div
      className="relative w-full h-full bg-black overflow-hidden select-none group"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Slides Track */}
      <div
        className="flex h-full w-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {media.map((m, idx) => (
          <div key={m.media_id ?? m.tempId ?? idx} className="w-full h-full flex-shrink-0 relative">
            {m.type === "VIDEO" ? (
              <video
                src={m.url}
                poster={m.thumbnail}
                autoPlay={idx === currentIndex}
                muted
                playsInline
                onEnded={handleVideoEnded}
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={m.url}
                alt=""
                className="w-full h-full object-cover"
                loading={idx <= 1 ? "eager" : "lazy"}
              />
            )}
          </div>
        ))}
      </div>

      {/* Desktop Navigation Arrows */}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); goToPrev(); resetTimer(); }}
        className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm z-10"
        aria-label="Previous slide"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); goToNext(); resetTimer(); }}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm z-10"
        aria-label="Next slide"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Instagram-style Dot Indicators */}
      <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 z-10 pointer-events-auto">
        {media.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={(e) => { e.stopPropagation(); goToSlide(idx); }}
            className={`transition-all duration-300 rounded-full ${
              idx === currentIndex
                ? "w-2.5 h-2.5 bg-white shadow-md scale-110"
                : "w-1.5 h-1.5 bg-white/50 hover:bg-white/80"
            }`}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
