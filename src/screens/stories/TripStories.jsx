import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Heart,
  MessageCircle,
  Send,
  Plus,
  Sparkles,
  Lock,
  Globe,
  MoreVertical,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  Loader2,
  Share2,
  Flag,
} from "lucide-react";
import StoryMediaCarousel from "@/components/stories/StoryMediaCarousel";
import {
  setPage,
  appendPage,
  setLoading,
  setLoadingMore,
  setError,
  toggleLikeLocal,
  setLikeState,
  removePost,
} from "@/store/slices/storiesSlice";
import { useAuth } from "@/contexts/AuthContext";
import StoryCommentsBottomSheet from "@/components/stories/StoryCommentsBottomSheet";

const PAGE_SIZE = 12;

export const CARD_SIZE =
  "w-[calc(100vw-32px)] max-w-[380px] md:w-[380px] lg:w-[420px]";
const FEED_CARD_HEIGHT = "h-[min(calc(100dvh-140px),640px)]";

function timeAgo(iso) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const min = Math.round(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  return `${Math.floor(hr / 24)}d`;
}

export default function TripStories() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { user } = useAuth();
  const items = useSelector((s) => s.stories.items);
  const nextCursor = useSelector((s) => s.stories.next_cursor);
  const loading = useSelector((s) => s.stories.loading);
  const loadingMore = useSelector((s) => s.stories.loadingMore);
  const feedRef = useRef(null);
  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Edit, Delete modal & comments bottom sheet state
  const [postToEdit, setPostToEdit] = useState(null);
  const [postToDelete, setPostToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [activeCommentPost, setActiveCommentPost] = useState(null);

  const loadPage = useCallback(
    async (cursor, replace) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      if (replace) dispatch(setLoading(true));
      else dispatch(setLoadingMore(true));
      try {
        const { data } = await api.get("/stories/posts", {
          params: { cursor: cursor ?? undefined, limit: PAGE_SIZE },
        });
        dispatch(replace ? setPage(data) : appendPage(data));
        dispatch(setError(null));
      } catch (err) {
        const msg = formatApiError(err.response?.data?.detail) || err.message;
        dispatch(setError(msg));
        toast.error(msg);
      } finally {
        loadingRef.current = false;
        dispatch(setLoading(false));
        dispatch(setLoadingMore(false));
      }
    },
    [dispatch],
  );

  // Initial load — fetch only if Redux store doesn't already have items
  useEffect(() => {
    if (items.length === 0) {
      loadPage(null, true);
    }
  }, []); // eslint-disable-line

  // Infinite scroll
  useEffect(() => {
    if (!sentinelRef.current || !feedRef.current) return undefined;
    const el = sentinelRef.current;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && nextCursor && !loadingRef.current) {
          loadPage(nextCursor, false);
        }
      },
      { root: feedRef.current, rootMargin: "300px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [nextCursor, loadPage]);

  // Observer for active post tracking + video play/pause
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed || items.length === 0) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = Number(entry.target.dataset.snapIndex);
          const videos = entry.target.querySelectorAll("video");
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            setActiveIndex(idx);
            videos.forEach((v) => v.play().catch(() => { }));
          } else {
            videos.forEach((v) => v.pause());
          }
        });
      },
      { root: feed, threshold: [0, 0.6, 1] },
    );
    feed
      .querySelectorAll("[data-snap-section]")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items.length]);

  const scrollToIndex = useCallback(
    (idx) => {
      const feed = feedRef.current;
      if (!feed) return;
      const clamped = Math.max(0, Math.min(items.length - 1, idx));
      feed
        .querySelector(`[data-snap-index="${clamped}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [items.length],
  );

  const onToggleLike = async (post) => {
    dispatch(toggleLikeLocal({ post_id: post.post_id }));
    try {
      const { data } = await api.post(`/stories/posts/${post.post_id}/like`);
      dispatch(setLikeState({ post_id: post.post_id, ...data }));
    } catch (err) {
      dispatch(
        setLikeState({
          post_id: post.post_id,
          liked: post.liked_by_me,
          like_count: post.like_count,
        }),
      );
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  const confirmDeletePost = async () => {
    if (!postToDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/stories/posts/${postToDelete.post_id}`);
      dispatch(removePost(postToDelete.post_id));
      toast.success("Post deleted successfully");
      setPostToDelete(null);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="h-dvh flex flex-col overflow-hidden overflow-x-hidden">
      {/* Sticky header */}
      <header className="shrink-0 sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 sm:px-6 lg:px-12 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-3 max-w-5xl mx-auto w-full">
          <div className="min-w-0">
            <div className="uppercase-label">Trip Stories</div>
            <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm truncate">
              Stories &amp; trips shared by the MyGroupTrip community.
            </p>
          </div>
          <Link href="/user/stories/new" className="shrink-0">
            <Button
              className="rounded-full bg-[#002FA7] hover:bg-[#001f6e] text-white"
              data-testid="new-post-btn"
            >
              <Plus className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">New story</span>
            </Button>
          </Link>
        </div>
      </header>

      {/* Vertical snap feed */}
      <div
        ref={feedRef}
        className="flex-1 min-h-0 overflow-y-auto snap-y snap-mandatory scroll-smooth focus:outline-none"
        tabIndex={0}
        data-testid="trip-stories-feed"
      >
        {loading && items.length === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 py-8">
            <Skeleton className="w-[380px] h-[500px] rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
          </div>
        )}

        {!loading && items.length === 0 && (
          <div
            className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6"
            data-testid="feed-empty-state"
          >
            <div className="w-12 h-12 rounded-full bg-[#002FA7]/10 flex items-center justify-center text-[#002FA7] mb-3">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="font-display text-lg font-bold">No stories yet</div>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              Be the first to share your trip story with the community.
            </p>
            <Link href="/user/stories/new" className="mt-4">
              <Button className="bg-[#002FA7] hover:bg-[#001f6e] text-white rounded-full">
                Create first story
              </Button>
            </Link>
          </div>
        )}

        {items.map((post, idx) => (
          <section
            key={post.post_id}
            data-snap-section
            data-snap-index={idx}
            className="h-[calc(100dvh-64px)] w-full snap-start snap-always flex items-center justify-center p-2 sm:p-4 shrink-0"
          >
            <PostCard
              post={post}
              onLike={onToggleLike}
              onOpen={() => router.push(`/user/stories/${post.post_id}`)}
              onOpenComments={() => setActiveCommentPost(post)}
              onEdit={() => router.push(`/user/stories/edit/${post.post_id}`)}
              onDelete={() => setPostToDelete(post)}
              canDelete={post.is_mine || String(user?.role || "").toUpperCase() === "ADMIN"}
            />
          </section>
        ))}

        <div ref={sentinelRef} className="h-12 w-full flex items-center justify-center shrink-0">
          {loadingMore && <Loader2 className="w-5 h-5 animate-spin text-[#002FA7]" />}
        </div>
      </div>

      {/* Up/Down navigation — desktop */}
      {items.length > 1 && (
        <div className="hidden lg:flex flex-col gap-3 fixed right-6 top-1/2 -translate-y-1/2 z-40">
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="w-11 h-11 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur flex items-center justify-center text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-md"
            aria-label="Previous post"
            data-testid="shorts-up-btn"
          >
            <ChevronUp className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex === items.length - 1}
            className="w-11 h-11 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur flex items-center justify-center text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-md"
            aria-label="Next post"
            data-testid="shorts-down-btn"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
        </div>
      )}

      {/* Delete Post Confirmation Dialog */}
      <Dialog open={!!postToDelete} onOpenChange={(o) => !o && !deleting && setPostToDelete(null)}>
        <DialogContent className="bg-card border-border max-w-sm" data-testid="delete-post-dialog">
          <DialogHeader>
            <DialogTitle className="font-display">Delete post?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this post? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-3">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setPostToDelete(null)}
              data-testid="cancel-delete-post-btn"
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-[#FF3B30] hover:bg-[#d63027] text-white font-semibold"
              disabled={deleting}
              onClick={confirmDeletePost}
              data-testid="confirm-delete-post-btn"
            >
              {deleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Story Comments Bottom Sheet */}
      <StoryCommentsBottomSheet
        open={!!activeCommentPost}
        onOpenChange={(o) => !o && setActiveCommentPost(null)}
        post={activeCommentPost}
      />
    </div>
  );
}

function PostCard({ post, onLike, onOpen, onOpenComments, onEdit, onDelete, canDelete }) {
  const router = useRouter();
  const initials = (post.user_name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  const handleHeaderClick = () => {
    if (post.trip_id) {
      router.push(`/user/trips/${post.trip_id}`);
    }
  };

  return (
    <Card
      className={`${CARD_SIZE} ${FEED_CARD_HEIGHT} overflow-hidden border-border bg-card flex flex-col rounded-2xl`}
      data-testid={`post-${post.post_id}`}
    >
      {/* Fixed Height Header */}
      <div
        className="h-[60px] flex items-center justify-between gap-3 px-3 sm:px-4 shrink-0 transition-colors border-b border-border/40 overflow-hidden"
      >
        <div
          onClick={handleHeaderClick}
          className={`flex items-center gap-3 flex-1 min-w-0 ${post.trip_id ? "cursor-pointer hover:opacity-80" : ""
            }`}
        >
          <Avatar className="w-9 h-9 sm:w-10 sm:h-10 shrink-0">
            <AvatarImage src={post.user_picture} />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="font-display font-semibold text-sm truncate">
              <span>{post.user_name}</span>
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap truncate">
              <span className="truncate max-w-[140px] font-medium text-primary hover:underline">
                {post.trip_name || "Trip"}
              </span>
              <span>·</span>
              <span>{timeAgo(post.created_at)}</span>
              <span>·</span>
              {post.privacy === "private" ? (
                <span className="inline-flex items-center gap-0.5">
                  <Lock className="w-3 h-3" /> Members
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5">
                  <Globe className="w-3 h-3" /> Public
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Three-Dot Menu (⋮) for Share, Edit & Delete Options */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground shrink-0"
              onClick={(e) => e.stopPropagation()}
              data-testid={`story-menu-btn-${post.post_id}`}
            >
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44" onClick={(e) => e.stopPropagation()}>
            {canDelete ? (
              <>
                {onEdit && (
                  <DropdownMenuItem
                    onClick={() => onEdit(post)}
                    data-testid={`story-edit-option-${post.post_id}`}
                  >
                    <Pencil className="w-4 h-4 mr-2 text-primary" /> Edit Story
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/user/stories`;
                    if (navigator.share) {
                      navigator.share({ title: post.caption || "Trip Story", url: shareUrl }).catch(() => { });
                    } else if (navigator.clipboard) {
                      navigator.clipboard.writeText(shareUrl);
                      toast.success("Story link copied!");
                    }
                  }}
                  data-testid={`story-share-option-${post.post_id}`}
                >
                  <Share2 className="w-4 h-4 mr-2" /> Share
                </DropdownMenuItem>
                {onDelete && <DropdownMenuSeparator />}
                {onDelete && (
                  <DropdownMenuItem
                    onClick={() => onDelete(post)}
                    className="text-destructive focus:text-destructive font-medium"
                    data-testid={`story-delete-option-${post.post_id}`}
                  >
                    <Trash2 className="w-4 h-4 mr-2" /> Delete Story
                  </DropdownMenuItem>
                )}
              </>
            ) : (
              <>
                <DropdownMenuItem
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/user/stories`;
                    if (navigator.share) {
                      navigator.share({ title: post.caption || "Trip Story", url: shareUrl }).catch(() => { });
                    } else if (navigator.clipboard) {
                      navigator.clipboard.writeText(shareUrl);
                      toast.success("Story link copied!");
                    }
                  }}
                  data-testid={`story-share-option-${post.post_id}`}
                >
                  <Share2 className="w-4 h-4 mr-2" /> Share
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => toast.success("Story reported")}
                  className="text-muted-foreground"
                  data-testid={`story-report-option-${post.post_id}`}
                >
                  <Flag className="w-4 h-4 mr-2" /> Report
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Media area */}
      <div className="flex-1 min-h-0 bg-black overflow-hidden relative">
        <StoryMediaCarousel media={post.media || []} postId={post.post_id} />
      </div>

      {/* Fixed Height Footer Bar (Like, Comment, Share) */}
      <div className="h-[48px] flex items-center gap-4 sm:gap-5 px-3 sm:px-4 shrink-0 border-t border-border/40 overflow-hidden">
        <button
          type="button"
          onClick={() => onLike(post)}
          className="flex items-center gap-1.5 shrink-0"
          data-testid={`like-btn-${post.post_id}`}
        >
          <Heart
            className={`w-5 h-5 ${post.liked_by_me ? "text-[#FF3B30] fill-[#FF3B30]" : "text-foreground"}`}
          />
          <span className="text-sm font-medium">{post.like_count}</span>
        </button>
        <button
          type="button"
          onClick={onOpenComments || onOpen}
          className="flex items-center gap-1.5 hover:text-primary transition-colors shrink-0"
          data-testid={`comment-btn-${post.post_id}`}
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-sm font-medium">{post.comment_count}</span>
        </button>
        {post.privacy === "public" && (
          <button
            type="button"
            className="flex items-center gap-1.5 shrink-0"
            onClick={async () => {
              try {
                const url = `${window.location.origin}/user/stories/${post.post_id}`;
                if (navigator.share)
                  await navigator.share({
                    url,
                    title: post.trip_name || "Trip post",
                  });
                else {
                  await navigator.clipboard.writeText(url);
                  toast.success("Link copied");
                }
              } catch {
                /* user cancelled */
              }
            }}
            data-testid={`share-btn-${post.post_id}`}
          >
            <Send className="w-5 h-5" />
          </button>
        )}
      </div>

      {post.caption && (
        <div className="px-3 sm:px-4 py-2 text-sm shrink-0 truncate overflow-hidden max-h-[42px] border-t border-border/20 bg-card">
          <span className="font-semibold">{post.user_name}</span> {post.caption}
        </div>
      )}
    </Card>
  );
}
