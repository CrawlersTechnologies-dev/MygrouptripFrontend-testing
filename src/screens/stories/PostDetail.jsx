import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ArrowLeft, Heart, MessageCircle, Send, Lock, Globe, Trash2, Loader2, MoreVertical, Pencil, Check } from "lucide-react";
import { toggleLikeLocal, setLikeState, bumpCommentCount, removePost } from "@/store/slices/storiesSlice";
import { useAuth } from "@/contexts/AuthContext";

function timeAgo(iso) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const min = Math.round(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  return `${Math.floor(hr / 24)}d`;
}

export default function PostDetail() {
  const { postId } = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [editingComment, setEditingComment] = useState(null);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const listEndRef = useRef(null);

  const EDIT_WINDOW_MS = 2 * 60 * 1000; // 2 minutes

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        api.get(`/stories/posts/${postId}`),
        api.get(`/stories/posts/${postId}/comments`),
      ]);
      setPost(p.data);
      setComments(c.data || []);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally { setLoading(false); }
  }, [postId]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (listEndRef.current && !editingComment) listEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [comments.length, editingComment]);

  const onLike = async () => {
    if (!post) return;
    const before = { liked_by_me: post.liked_by_me, like_count: post.like_count };
    setPost({ ...post, liked_by_me: !post.liked_by_me, like_count: post.like_count + (post.liked_by_me ? -1 : 1) });
    dispatch(toggleLikeLocal({ post_id: post.post_id }));
    try {
      const { data } = await api.post(`/stories/posts/${post.post_id}/like`);
      setPost((p) => p ? { ...p, liked_by_me: data.liked, like_count: data.like_count } : p);
      dispatch(setLikeState({ post_id: post.post_id, ...data }));
    } catch (err) {
      setPost((p) => p ? { ...p, ...before } : p);
      dispatch(setLikeState({ post_id: post.post_id, liked: before.liked_by_me, like_count: before.like_count }));
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  const handleStartEdit = (comment) => {
    const elapsed = Date.now() - new Date(comment.created_at).getTime();
    if (elapsed > EDIT_WINDOW_MS) {
      toast.error("Comments can only be edited within 2 minutes of posting");
      return;
    }
    setEditingComment(comment);
    setText(comment.text);
  };

  const handleCancelEdit = () => {
    setEditingComment(null);
    setText("");
  };

  const handleDeleteComment = async (commentId) => {
    if (!commentId || !postId) return;
    const prevComments = [...comments];
    setComments((prev) => prev.filter((c) => c.comment_id !== commentId));
    setPost((p) => (p ? { ...p, comment_count: Math.max(0, p.comment_count - 1) } : p));
    dispatch(bumpCommentCount({ post_id: postId, by: -1 }));

    try {
      await api.delete(`/stories/posts/${postId}/comments/${commentId}`);
      toast.success("Comment deleted");
      if (editingComment?.comment_id === commentId) {
        setEditingComment(null);
        setText("");
      }
    } catch (err) {
      setComments(prevComments);
      setPost((p) => (p ? { ...p, comment_count: p.comment_count + 1 } : p));
      dispatch(bumpCommentCount({ post_id: postId, by: 1 }));
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  const onSubmit = async () => {
    const t = text.trim();
    if (!t || posting || !post) return;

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
        const { data } = await api.patch(`/stories/posts/${postId}/comments/${editingComment.comment_id}`, { text: t });
        setComments((prev) => prev.map((c) => (c.comment_id === editingComment.comment_id ? data : c)));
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

    setPosting(true);
    const tempId = `tmp_${Date.now()}`;
    const optimistic = {
      comment_id: tempId,
      user_id: user?.user_id ?? "",
      user_name: user?.name ?? "You",
      user_picture: user?.picture ?? "",
      text: t,
      created_at: new Date().toISOString(),
    };
    setComments((prev) => [...prev, optimistic]);
    setText("");
    try {
      const { data } = await api.post(`/stories/posts/${postId}/comments`, { text: t });
      setComments((prev) => prev.map((c) => c.comment_id === tempId ? data : c));
      setPost((p) => p ? { ...p, comment_count: p.comment_count + 1 } : p);
      dispatch(bumpCommentCount({ post_id: postId, by: 1 }));
    } catch (err) {
      setComments((prev) => prev.filter((c) => c.comment_id !== tempId));
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally { setPosting(false); }
  };

  const confirmDelete = async () => {
    if (!post) return;
    setDeleting(true);
    try {
      await api.delete(`/stories/posts/${postId}`);
      dispatch(removePost(postId));
      toast.success("Post deleted successfully");
      router.push("/user/stories");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setDeleting(false);
      setOpenDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 md:p-12 max-w-2xl mx-auto">
        <Card className="p-6 h-96 animate-pulse bg-neutral-100 border-neutral-200" />
      </div>
    );
  }
  if (!post) return null;

  const initials = (post.user_name || "U").split(" ").map((p) => p[0]).slice(0, 2).join("");
  const canDelete = post.is_mine || String(user?.role || "").toUpperCase() === "ADMIN";

  return (
    <div className="p-6 md:p-12 max-w-2xl mx-auto">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        data-testid="post-back-btn"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <Card className="mt-3 overflow-hidden">
        <div className="flex items-center gap-3 p-4">
          <Avatar className="w-10 h-10">
            <AvatarImage src={post.user_picture} />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm truncate">{post.user_name}</div>
            <div className="text-xs text-muted-foreground truncate">
              {post.trip_name}{post.location ? ` · ${post.location}` : ""} · {timeAgo(post.created_at)}
            </div>
          </div>
          <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground bg-muted px-2 py-1 rounded-full shrink-0">
            {post.privacy === "private" ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
            {post.privacy}
          </div>

          {/* Three-Dot Options Menu (⋮) for Edit & Delete */}
          {canDelete && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground shrink-0"
                  data-testid="post-detail-menu-btn"
                >
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  onClick={() => router.push(`/user/stories/edit/${postId}`)}
                  data-testid="post-detail-edit-option"
                >
                  <Pencil className="w-4 h-4 mr-2 text-primary" /> Edit Story
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setOpenDeleteModal(true)}
                  className="text-destructive focus:text-destructive font-medium"
                  data-testid="post-detail-delete-option"
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Delete Story
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {post.photos && post.photos.length > 0 && (
          <div className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth aspect-square bg-black">
            {post.photos.map((src, idx) => (
              <img key={idx} src={src} alt="" className="w-full flex-shrink-0 snap-center object-cover" loading={idx === 0 ? "eager" : "lazy"} />
            ))}
          </div>
        )}

        <div className="flex items-center gap-5 px-4 pt-3">
          <button type="button" onClick={onLike} className="flex items-center gap-1.5" data-testid="like-btn">
            <Heart className={`w-5 h-5 ${post.liked_by_me ? "text-[#FF3B30] fill-[#FF3B30]" : ""}`} />
            <span className="text-sm font-medium">{post.like_count}</span>
          </button>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MessageCircle className="w-5 h-5" />
            <span className="text-sm font-medium">{post.comment_count}</span>
          </div>
        </div>

        {post.caption && (
          <div className="px-4 py-3 text-sm">
            <span className="font-semibold">{post.user_name}</span> {post.caption}
          </div>
        )}

        <div className="border-t border-border px-4 py-3">
          <div className="text-xs uppercase-label mb-3">Comments</div>
          {comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Be the first to comment.</p>
          ) : (
            <ul className="space-y-3">
              {comments.map((c) => {
                const ci = (c.user_name || "U").split(" ").map((p) => p[0]).slice(0, 2).join("");
                const currentUserId = user?.user_id || user?.id;
                const canEdit = c.user_id === currentUserId && (Date.now() - new Date(c.created_at).getTime()) <= EDIT_WINDOW_MS;
                const canDelete = c.user_id === currentUserId || post?.user_id === currentUserId || String(user?.role || "").toUpperCase() === "ADMIN";

                return (
                  <li key={c.comment_id} className="flex items-start gap-2.5 text-sm group" data-testid={`comment-item-${c.comment_id}`}>
                    <Avatar className="w-7 h-7 mt-0.5">
                      <AvatarImage src={c.user_picture} />
                      <AvatarFallback className="bg-primary text-primary-foreground text-[10px]">{ci}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 bg-muted/60 rounded-lg p-2.5">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-0.5">
                        <span className="font-semibold text-foreground">{c.user_name}</span>
                        <div className="flex items-center gap-2">
                          <span>{timeAgo(c.created_at)}</span>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleStartEdit(c)}
                              className="text-muted-foreground hover:text-primary transition-colors p-0.5"
                              data-testid={`edit-comment-btn-${c.comment_id}`}
                              title="Edit comment (within 2 min)"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(c.comment_id)}
                              className="text-muted-foreground hover:text-destructive transition-colors p-0.5"
                              data-testid={`delete-comment-btn-${c.comment_id}`}
                              title="Delete comment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-sm break-words">{c.text}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div ref={listEndRef} />
        </div>

        {/* Editing Banner */}
        {editingComment && (
          <div className="px-4 py-2 bg-primary/10 border-t border-primary/20 flex items-center justify-between text-xs text-primary font-medium">
            <span className="flex items-center gap-1.5 truncate">
              <Pencil className="w-3.5 h-3.5 shrink-0" /> Editing comment (within 2 min)
            </span>
            <button
              type="button"
              onClick={handleCancelEdit}
              className="text-foreground hover:underline font-semibold"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="p-4 border-t border-border bg-card flex items-end gap-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={editingComment ? "Edit your comment…" : "Add a comment…"}
            className="min-h-[44px] max-h-24 resize-none"
            rows={1}
            data-testid="comment-textarea"
          />
          <Button
            onClick={onSubmit}
            disabled={posting || !text.trim()}
            className="bg-primary text-primary-foreground hover:bg-primary/90 h-11"
            data-testid="comment-submit-btn"
          >
            {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : editingComment ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      </Card>

      {/* Delete Confirmation Modal */}
      <Dialog open={openDeleteModal} onOpenChange={(o) => !o && !deleting && setOpenDeleteModal(false)}>
        <DialogContent className="bg-card border-border max-w-sm" data-testid="delete-post-detail-dialog">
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
              onClick={() => setOpenDeleteModal(false)}
              data-testid="cancel-delete-detail-btn"
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-[#FF3B30] hover:bg-[#d63027] text-white font-semibold"
              disabled={deleting}
              onClick={confirmDelete}
              data-testid="confirm-delete-detail-btn"
            >
              {deleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
