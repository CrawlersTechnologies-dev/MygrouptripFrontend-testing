import { useEffect, useRef, useState, useCallback } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  X, Heart, Send, MessageCircle, RefreshCw, Loader2, CornerDownRight, Smile, Trash2, Pencil, Check,
} from "lucide-react";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useDispatch } from "react-redux";
import { bumpCommentCount } from "@/store/slices/storiesSlice";

// Module-level comments memory cache for 0ms reopening
const commentCache = new Map();

const EMOJI_CHIPS = ["❤️", "🔥", "😍", "👏", "🙌", "😂", "🎉", "💯"];
const EDIT_WINDOW_MS = 2 * 60 * 1000; // 2 minutes

function timeAgo(iso) {
  if (!iso) return "";
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const min = Math.round(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  return `${Math.floor(hr / 24)}d`;
}

export default function StoryCommentsBottomSheet({ open, onOpenChange, post, onCommentCountBump }) {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const postId = post?.post_id;

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null); // { comment_id, user_name }
  const [editingComment, setEditingComment] = useState(null); // { comment_id, text, created_at }
  const [commentLikes, setCommentLikes] = useState({}); // { [commentId]: { liked: boolean, count: number } }

  const inputRef = useRef(null);
  const listEndRef = useRef(null);
  const listContainerRef = useRef(null);

  // Fetch comments with cache fallback
  const fetchComments = useCallback(async (isRefresh = false) => {
    if (!postId) return;
    if (isRefresh) setRefreshing(true);
    else if (!commentCache.has(postId)) setLoading(true);

    try {
      const { data } = await api.get(`/stories/posts/${postId}/comments`);
      const commentList = Array.isArray(data) ? data : [];
      setComments(commentList);
      commentCache.set(postId, commentList);
    } catch (err) {
      if (!commentCache.has(postId)) {
        toast.error(formatApiError(err.response?.data?.detail) || err.message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [postId]);

  // Handle open state
  useEffect(() => {
    if (open && postId) {
      // 1. Instant load from cache if available
      if (commentCache.has(postId)) {
        setComments(commentCache.get(postId));
      } else {
        setComments([]);
      }
      // 2. Fetch fresh comments in background
      fetchComments();

      // 3. Auto-focus input after transition
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setText("");
      setReplyingTo(null);
      setEditingComment(null);
    }
  }, [open, postId, fetchComments]);

  // Scroll to bottom on new comment
  const scrollToBottom = () => {
    setTimeout(() => {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  // Reply to comment handler
  const handleStartReply = (comment) => {
    setEditingComment(null);
    setReplyingTo(comment);
    const mention = `@${comment.user_name} `;
    if (!text.startsWith(mention)) {
      setText(mention + text);
    }
    inputRef.current?.focus();
  };

  // Start editing a comment (valid within 2 minutes)
  const handleStartEdit = (comment) => {
    const elapsed = Date.now() - new Date(comment.created_at).getTime();
    if (elapsed > EDIT_WINDOW_MS) {
      toast.error("Comments can only be edited within 2 minutes of posting");
      return;
    }
    setReplyingTo(null);
    setEditingComment(comment);
    setText(comment.text);
    inputRef.current?.focus();
  };

  const handleCancelEdit = () => {
    setEditingComment(null);
    setText("");
  };

  // Delete comment handler
  const handleDeleteComment = async (commentId) => {
    if (!commentId || !postId) return;
    const prevComments = [...comments];
    const updated = comments.filter((c) => c.comment_id !== commentId);
    setComments(updated);
    commentCache.set(postId, updated);

    dispatch(bumpCommentCount({ post_id: postId, by: -1 }));
    onCommentCountBump?.(postId, -1);

    try {
      await api.delete(`/stories/posts/${postId}/comments/${commentId}`);
      toast.success("Comment deleted");
      if (editingComment?.comment_id === commentId) {
        setEditingComment(null);
        setText("");
      }
    } catch (err) {
      setComments(prevComments);
      commentCache.set(postId, prevComments);
      dispatch(bumpCommentCount({ post_id: postId, by: 1 }));
      onCommentCountBump?.(postId, 1);
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  // Like comment handler
  const handleToggleCommentLike = (commentId) => {
    setCommentLikes((prev) => {
      const current = prev[commentId] || { liked: false, count: 0 };
      return {
        ...prev,
        [commentId]: {
          liked: !current.liked,
          count: current.liked ? Math.max(0, current.count - 1) : current.count + 1,
        },
      };
    });
  };

  // Emoji chip tap handler
  const handleEmojiTap = (emoji) => {
    setText((prev) => prev + emoji);
    inputRef.current?.focus();
  };

  // Add / Edit comment submit handler
  const handleSubmit = async (e) => {
    e?.preventDefault();
    const commentText = text.trim();
    if (!commentText || posting || !postId) return;

    // Handle EDIT mode
    if (editingComment) {
      const elapsed = Date.now() - new Date(editingComment.created_at).getTime();
      if (elapsed > EDIT_WINDOW_MS) {
        toast.error("2-minute edit window has expired");
        setEditingComment(null);
        setText("");
        return;
      }

      setPosting(true);
      try {
        const { data } = await api.patch(
          `/stories/posts/${postId}/comments/${editingComment.comment_id}`,
          { text: commentText }
        );
        setComments((prev) => {
          const synced = prev.map((c) => (c.comment_id === editingComment.comment_id ? data : c));
          commentCache.set(postId, synced);
          return synced;
        });
        toast.success("Comment updated");
        setEditingComment(null);
        setText("");
      } catch (err) {
        toast.error(formatApiError(err.response?.data?.detail) || err.message);
      } finally {
        setPosting(false);
      }
      return;
    }

    // Handle NEW comment mode
    setPosting(true);
    const tempId = `tmp_${Date.now()}`;
    const optimisticComment = {
      comment_id: tempId,
      user_id: user?.user_id || "",
      user_name: user?.name || "You",
      user_picture: user?.picture || "",
      text: commentText,
      created_at: new Date().toISOString(),
      replying_to: replyingTo?.user_name || null,
    };

    // Optimistic UI updates
    const updatedList = [...comments, optimisticComment];
    setComments(updatedList);
    commentCache.set(postId, updatedList);
    setText("");
    setReplyingTo(null);
    scrollToBottom();

    // Bump Redux & parent counter
    dispatch(bumpCommentCount({ post_id: postId, by: 1 }));
    onCommentCountBump?.(postId, 1);

    try {
      const { data } = await api.post(`/stories/posts/${postId}/comments`, { text: commentText });
      // Replace temp with server data
      setComments((prev) => {
        const synced = prev.map((c) => (c.comment_id === tempId ? data : c));
        commentCache.set(postId, synced);
        return synced;
      });
    } catch (err) {
      // Rollback on error
      setComments((prev) => {
        const reverted = prev.filter((c) => c.comment_id !== tempId);
        commentCache.set(postId, reverted);
        return reverted;
      });
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setPosting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in-0 duration-200"
      onClick={() => onOpenChange(false)}
      data-testid="story-comments-modal-backdrop"
    >
      <div
        className="w-full sm:max-w-lg bg-card text-card-foreground rounded-t-3xl sm:rounded-2xl border border-border/80 shadow-2xl flex flex-col h-[75dvh] sm:h-[640px] max-h-[90dvh] overflow-hidden animate-in slide-in-from-bottom-5 duration-250"
        onClick={(e) => e.stopPropagation()}
        data-testid="story-comments-bottom-sheet"
      >
        {/* Mobile Drag Indicator Bar */}
        <div className="w-12 h-1.5 rounded-full bg-muted-foreground/20 mx-auto mt-2.5 mb-1 cursor-grab shrink-0 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 shrink-0">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            <h2 className="font-display font-bold text-base tracking-tight">
              Comments ({comments.length || post?.comment_count || 0})
            </h2>
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
              onClick={() => fetchComments(true)}
              disabled={refreshing}
              title="Refresh comments"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
              onClick={() => onOpenChange(false)}
              data-testid="close-comments-sheet-btn"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Comments List */}
        <div
          ref={listContainerRef}
          className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 scroll-smooth"
          data-testid="story-comments-list"
        >
          {loading && comments.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-muted-foreground gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" /> Loading comments…
            </div>
          ) : comments.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center text-muted-foreground p-6">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-2">
                <MessageCircle className="w-6 h-6 text-muted-foreground/60" />
              </div>
              <p className="font-display font-semibold text-sm">No comments yet</p>
              <p className="text-xs text-muted-foreground mt-0.5">Be the first to share your thoughts!</p>
            </div>
          ) : (
            comments.map((c) => {
              const likedState = commentLikes[c.comment_id] || { liked: false, count: 0 };
              const currentUserId = user?.user_id || user?.id;
              const canEdit = c.user_id === currentUserId && (Date.now() - new Date(c.created_at).getTime()) <= EDIT_WINDOW_MS;
              const canDelete = c.user_id === currentUserId || post?.user_id === currentUserId || String(user?.role || "").toUpperCase() === "ADMIN";

              return (
                <div key={c.comment_id} className="flex gap-3 text-sm group" data-testid={`comment-item-${c.comment_id}`}>
                  <Avatar className="w-8 h-8 shrink-0 mt-0.5 border border-border/40">
                    <AvatarImage src={c.user_picture} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                      {(c.user_name || "U")[0]}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="bg-muted/40 rounded-2xl px-3.5 py-2 border border-border/40">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-foreground truncate">{c.user_name}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">{timeAgo(c.created_at)}</span>
                      </div>
                      <p className="text-sm mt-0.5 whitespace-pre-wrap break-words leading-relaxed text-foreground">
                        {c.text}
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-3.5 mt-1 px-2 text-xs text-muted-foreground">
                      <button
                        type="button"
                        onClick={() => handleToggleCommentLike(c.comment_id)}
                        className={`flex items-center gap-1 hover:text-foreground transition-colors ${
                          likedState.liked ? "text-destructive font-semibold" : ""
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${likedState.liked ? "fill-destructive text-destructive" : ""}`} />
                        {likedState.count > 0 && <span>{likedState.count}</span>}
                        <span>Like</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartReply(c)}
                        className="hover:text-foreground transition-colors flex items-center gap-1"
                      >
                        <CornerDownRight className="w-3.5 h-3.5" />
                        Reply
                      </button>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleStartEdit(c)}
                          className="hover:text-primary transition-colors flex items-center gap-1"
                          data-testid={`edit-comment-btn-${c.comment_id}`}
                          title="Edit comment (within 2 min)"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.comment_id)}
                          className="hover:text-destructive transition-colors flex items-center gap-1 text-muted-foreground"
                          data-testid={`delete-comment-btn-${c.comment_id}`}
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {/* Footer Area: Replying bar, Editing bar, Emoji bar, and Input */}
        <div className="p-3 border-t border-border/60 bg-card shrink-0 space-y-2">
          {/* Editing Context Bar */}
          {editingComment && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium border border-primary/20">
              <span className="truncate flex items-center gap-1.5">
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                Editing comment (within 2 min)
              </span>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="hover:text-foreground p-0.5 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Replying Context Bar */}
          {!editingComment && replyingTo && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium">
              <span className="truncate">Replying to <strong>@{replyingTo.user_name}</strong></span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="hover:text-foreground p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Quick Emoji Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {EMOJI_CHIPS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleEmojiTap(emoji)}
                className="text-base px-2 py-0.5 rounded-full hover:bg-muted transition-colors shrink-0"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Comment Form */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <Input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={editingComment ? "Edit your comment…" : replyingTo ? `Reply to @${replyingTo.user_name}…` : "Add a comment…"}
              className="h-11 rounded-full px-4 text-sm bg-muted/30 border-border/80 focus-visible:ring-primary"
              data-testid="story-comment-input"
            />
            <Button
              type="submit"
              disabled={!text.trim() || posting}
              size="icon"
              className="h-11 w-11 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shrink-0"
              data-testid="send-comment-btn"
            >
              {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : editingComment ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
