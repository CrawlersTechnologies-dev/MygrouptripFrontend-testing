import { getEventBookingState } from "@/lib/paymentConfirmation";
import React, { useState, useEffect } from "react";
import { useNavigate, useParams, Link, useLocation } from "react-router-dom";
import { getEventDetail, postEventAnnouncement, postEventReview, deleteEvent, createPublishOrder, verifyPublishPayment, formatApiError } from "@/lib/api";
import { loadRazorpayScript } from "@/utils/loadRazorpay";
import { useAuth } from "@/contexts/AuthContext";
import { EventBookingModal } from "@/components/events/EventBookingModal";
import SEOHead from "@/components/SEOHead";
import { PARTNER_BASE_URL } from "@/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { CategoryBadge } from "@/components/events/CategoryBadge";
import { HostProfileModal } from "@/components/events/HostProfileModal";
import useEventInventorySocket from "@/hooks/useEventInventorySocket";
import {
  Calendar,
  MapPin,
  Ticket,
  MessageSquare,
  Sparkles,
  Star,
  Users,
  QrCode,
  Megaphone,
  CheckCircle2,
  Share2,
  Lock,
  ChevronRight,
  ShieldCheck,
  Send,
  Loader2,
  Compass,
  Pencil,
  Trash2,
  BarChart3,
  Building2,
  Building,
  Plus,
  AlertCircle,
} from "lucide-react";

/**
 * `withSEO` is passed `false` by the App Router route that owns this page's head.
 * `SEOHead` writes through react-helmet-async *after* hydration, which would
 * overwrite the tags `generateMetadata` already emitted in the server HTML. The
 * default keeps the original behaviour for any remaining SPA caller.
 */
/** "Sat, 19 Dec 2026 · 5:00 pm" — exact date and time (change document, item 5). */
function formatEventWhen(event) {
  const d = new Date(event?.start_date || "");
  if (Number.isNaN(d.getTime())) return event?.start_date || "Date to be announced";
  let out = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const t = String(event?.start_time || "");
  const m = /^(\d{1,2}):(\d{2})/.exec(t.includes("T") ? new Date(t).toTimeString() : t);
  if (m) out += ` · ${new Date(2000, 0, 1, Number(m[1]), Number(m[2])).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`;
  return out;
}

export default function EventDetail({ eventId: eventIdProp = null, withSEO = true } = {}) {
  const params = useParams();
  const event_id = eventIdProp || params?.event_id;
  const navigate = useNavigate();
  const location = useLocation();
  const { user, activeMode } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  const isHostView = location.pathname.startsWith("/event-host") || activeMode === "HOST";

  // Modals
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showHostModal, setShowHostModal] = useState(false);

  const canEditOrDelete = event && (event.is_host || user?.user_id === event?.host_id || String(user?.role || "").toUpperCase() === "ADMIN");

  const handleDeleteEvent = async () => {
    try {
      setDeleting(true);
      await deleteEvent(event_id);
      toast.success("Event deleted successfully");
      navigate("/events");
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to delete event");
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  const handlePublishDraft = async () => {
    try {
      const pubOrder = await createPublishOrder(event_id);
      if (!pubOrder.publish_payment_required) {
        toast.success("Event published successfully! 🎉");
        fetchDetail();
        return;
      }

      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        toast.error("Razorpay SDK could not be loaded. Please try again.");
        return;
      }

      const rzp = new window.Razorpay({
        key: pubOrder.key_id,
        amount: pubOrder.amount_in_paise,
        currency: pubOrder.currency || "INR",
        order_id: pubOrder.razorpay_order_id,
        name: "MyGroupTrip",
        description: `Event Publishing Fee — ${event?.title || "Event"}`,
        image: "/fav.png",
        handler: async (response) => {
          try {
            await verifyPublishPayment(event_id, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success("Publishing fee paid! Event is now Published! 🎉");
            fetchDetail();
          } catch {
            toast.error("Payment received but publishing verification failed. Contact support.");
          }
        },
        modal: {
          ondismiss: () => {
            toast.error("Publishing payment cancelled. Event remains in Draft.");
          },
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to publish event");
    }
  };

  // Form states
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementContent, setAnnouncementContent] = useState("");
  const [submittingAnnouncement, setSubmittingAnnouncement] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const data = await getEventDetail(event_id);
      setEvent(data);
    } catch {
      setEvent(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (event_id) fetchDetail();
  }, [event_id]);

  useEventInventorySocket(
    event_id,
    (payload) => {
      if (payload) {
        setEvent((prev) => {
          if (!prev) return prev;
          const updatedTypes = Array.isArray(payload.ticket_types)
            ? prev.ticket_types?.map((t) => {
              const match = payload.ticket_types.find((item) => item.ticket_type_id === t.ticket_type_id);
              if (match) {
                return {
                  ...t,
                  quantity: match.quantity,
                  quantity_sold: match.quantity_sold,
                  booked_count: match.quantity_sold,
                };
              }
              return t;
            }) || payload.ticket_types
            : prev.ticket_types;

          const totalAvail = payload.total_available ?? updatedTypes?.reduce((acc, t) => acc + Math.max(0, (t.quantity || 0) - (t.quantity_sold || 0)), 0);

          return {
            ...prev,
            ...payload,
            allow_booking: payload.allow_booking !== undefined ? payload.allow_booking : prev.allow_booking,
            status: payload.status !== undefined ? payload.status : prev.status,
            ticket_types: updatedTypes,
            seats_remaining: totalAvail,
          };
        });
      }
    },
    Boolean(event_id)
  );

  const handleAnnouncement = async (e) => {
    e.preventDefault();
    if (!announcementTitle.trim() || !announcementContent.trim()) return;
    try {
      setSubmittingAnnouncement(true);
      await postEventAnnouncement(event_id, announcementTitle, announcementContent);
      toast.success("Announcement posted!");
      setAnnouncementTitle("");
      setAnnouncementContent("");
      fetchDetail();
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to post announcement");
    } finally {
      setSubmittingAnnouncement(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    try {
      setSubmittingReview(true);
      await postEventReview(event_id, reviewRating, reviewComment);
      toast.success("Review submitted!");
      setReviewComment("");
      fetchDetail();
    } catch (err) {
      toast.error(formatApiError(err) || "Only verified attendees can submit reviews");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <Skeleton className="w-full h-64 rounded-2xl" />
        <Skeleton className="w-2/3 h-8 rounded" />
        <Skeleton className="w-full h-40 rounded-xl" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-4">
        <Compass className="w-12 h-12 text-muted-foreground/40 mx-auto" />
        <h2 className="text-xl font-bold">Event Not Found</h2>
        <Link to="/user/events">
          <Button className="rounded-xl">Explore Events</Button>
        </Link>
      </div>
    );
  }

  const isPublished = event.status === "PUBLISHED" || event.status === "ACTIVE";
  const eventSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `https://www.mygrouptrip.in/events/${event_id}#breadcrumbs`,
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.mygrouptrip.in/" },
          { "@type": "ListItem", "position": 2, "name": "Events", "item": "https://www.mygrouptrip.in/events" },
          { "@type": "ListItem", "position": 3, "name": event.title || "Event Details", "item": `https://www.mygrouptrip.in/events/${event_id}` }
        ]
      },
      {
        "@type": "Event",
        "@id": `https://www.mygrouptrip.in/events/${event_id}#event`,
        "name": event.title || "Group Travel Event",
        "description": event.description || "Join this group travel experience on MyGroupTrip.",
        "startDate": event.start_time || undefined,
        "endDate": event.end_time || undefined,
        "eventStatus": "https://schema.org/EventScheduled",
        "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
        "location": {
          "@type": "Place",
          "name": event.location_name || event.city || "India",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": event.city || "India",
            "addressCountry": "IN"
          }
        },
        "image": event.cover_thumbnail || event.cover_image || "https://www.mygrouptrip.in/fav.png",
        "organizer": {
          "@type": "Organization",
          "@id": "https://www.mygrouptrip.in/#organization",
          "name": event.host_name || "MyGroupTrip Host",
          "url": "https://www.mygrouptrip.in/"
        },
        "isAccessibleForFree": !event.price || Number(event.price) === 0,
        ...(event.price && Number(event.price) > 0 ? {
          "offers": {
            "@type": "Offer",
            "url": `https://www.mygrouptrip.in/events/${event_id}`,
            "price": String(event.price),
            "priceCurrency": "INR",
            "availability": event.available_seats > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut"
          }
        } : {})
      }
    ]
  };

  return (
    <div className="min-h-screen bg-white pb-20 pt-4 text-slate-900">
      {withSEO && (
        <SEOHead
          title={event.title ? `${event.title} — Group Travel Event` : "Group Travel Event"}
          description={event.description?.slice(0, 160) || "Join this group travel event on MyGroupTrip."}
          canonical={`https://www.mygrouptrip.in/events/${event_id}`}
          ogImage={event.cover_thumbnail || event.cover_image || "https://www.mygrouptrip.in/fav.png"}
          noindex={!isPublished}
          schema={eventSchema}
        />
      )}
      <div className="mx-auto max-w-7xl space-y-6 px-4 font-sans sm:px-6 lg:px-8">

        {isHostView && (
          <div className="flex items-center justify-between bg-card border border-border p-4 rounded-2xl shadow-sm">
            <a href={`${PARTNER_BASE_URL}/manage/events`} className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1.5">
              ← Back to Host Events
            </a>
          </div>
        )}

        {/* 2-Column Main Layout matching Stitch Design */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left Main Column (2 Cols) */}
          <div className="lg:col-span-2 space-y-6">

            {/* Event Cover Hero Banner */}
            <div className="relative h-[300px] w-full overflow-hidden rounded-[28px] bg-slate-800 shadow-[0_18px_40px_rgba(15,23,42,0.12)] sm:h-[420px]">
              {event.cover_thumbnail || event.cover_image || event.banner_url || event.cover_url ? (
                (event.cover_thumbnail || event.cover_image || event.banner_url || event.cover_url).includes(".mp4") ||
                  (event.cover_thumbnail || event.cover_image || event.banner_url || event.cover_url).includes(".webm") ||
                  (event.cover_thumbnail || event.cover_image || event.banner_url || event.cover_url).startsWith("data:video") ? (
                  <video src={event.cover_thumbnail || event.cover_image || event.banner_url || event.cover_url} controls autoPlay loop muted className="w-full h-full object-cover" />
                ) : (
                  <img src={event.cover_thumbnail || event.cover_image || event.banner_url || event.cover_url} alt={event.title} className="w-full h-full object-cover" />
                )
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-primary/30 to-accent flex items-center justify-center">
                  <Compass className="w-16 h-16 text-primary/30" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

              <div className="absolute bottom-5 left-5 right-5 space-y-1.5 text-white">
                <div className="flex items-center gap-2">
                  <CategoryBadge category={event.category} />
                  <Badge variant="outline" className="bg-white/20 backdrop-blur-md border-white/30 text-white text-xs font-semibold">
                    {event.event_type === "free" ? "Free Entry" : "Paid Event"}
                  </Badge>
                </div>
                <h1 className="text-[26px] font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[40px]">{event.title}</h1>
                {event.subtitle && <p className="text-xs text-white/80">{event.subtitle}</p>}
                <button
                  type="button"
                  onClick={() => setShowHostModal(true)}
                  className="text-xs text-white/90 font-bold hover:text-white flex items-center gap-1.5 bg-white/10 hover:bg-white/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 transition-all w-fit cursor-pointer mt-1"
                >
                  <span>Hosted by {event.host_name || "Event Host"}</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400 text-black" />
                </button>
              </div>
            </div>

            {/* Quick Stats Bar */}
            <div className="grid grid-cols-2 gap-4 rounded-3xl border border-slate-200 bg-white p-5 text-xs shadow-[0_10px_30px_rgba(15,23,42,0.06)] sm:grid-cols-4">
              <div>
                <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">DATE</div>
                <div className="font-bold text-sm text-foreground mt-0.5">{formatEventWhen(event)}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">VENUE</div>
                <div className="font-bold text-sm text-foreground mt-0.5 truncate">{[event.venue_name, event.city].filter(Boolean).join(", ") || "Venue to be announced"}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">ATTENDEES</div>
                <div className="font-bold text-sm text-foreground mt-0.5">
                  {(() => {
                    const cap = event.total_capacity || event.max_participants || (event.ticket_types?.length > 0 ? event.ticket_types.reduce((acc, t) => acc + (t.quantity || 0), 0) : 0);
                    return cap ? `${event.booking_count ?? 0} / ${cap}` : `${event.booking_count ?? 0} going`;
                  })()}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">RATING</div>
                <div className="font-bold text-sm text-foreground mt-0.5 flex items-center gap-1">
                  {Number(event.rating_avg) > 0 ? <><Star className="w-4 h-4 text-amber-500 fill-amber-500" /> {Number(event.rating_avg).toFixed(1)}</> : <span className="text-slate-500">New</span>}
                </div>
              </div>
            </div>

            {/* Pinned Announcements Banner */}
            {event.announcements?.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
                <div className="flex items-center gap-2 text-amber-600 font-bold text-xs">
                  <Megaphone className="w-4 h-4 animate-bounce" /> Pinned Host Announcement
                </div>
                {event.announcements.slice(0, 2).map((anc) => (
                  <div key={anc.announcement_id} className="text-xs">
                    <span className="font-bold text-foreground">{anc.title}: </span>
                    <span className="text-muted-foreground">{anc.content}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Tabs Navigation */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="w-full justify-start rounded-2xl bg-card border border-border p-1">
                <TabsTrigger value="overview" className="rounded-xl text-xs font-bold px-5 py-2.5">
                  Overview & Tickets
                </TabsTrigger>
                <TabsTrigger value="reviews" className="rounded-xl text-xs font-bold px-5 py-2.5">
                  Reviews ({event.review_count})
                </TabsTrigger>
              </TabsList>

              {/* Tab 1: Overview & Location Map */}
              <TabsContent value="overview" className="space-y-6">
                <Card className="p-6 rounded-2xl border border-border shadow-sm space-y-4">
                  <h3 className="text-sm font-bold font-display">Event Description</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                    {event.description || "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat."}
                  </p>

                  <div className="pt-4 border-t border-border/60 space-y-3">
                    <h3 className="text-sm font-bold font-display">Location Map</h3>
                    <div className="h-48 rounded-2xl bg-muted/40 border border-border flex items-center justify-center">
                      <div className="text-center space-y-2 text-muted-foreground">
                        <MapPin className="w-8 h-8 text-primary/40 mx-auto" />
                        <span className="text-xs font-semibold block">{event.venue_name || event.city || "Event Venue Location"}</span>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Host Announcement Post Box */}
                {canEditOrDelete && (
                  <Card className="p-5 rounded-2xl border border-border space-y-3 bg-muted/20">
                    <h3 className="text-xs font-bold flex items-center gap-1.5">
                      <Megaphone className="w-4 h-4 text-primary" /> Post Event Host Announcement
                    </h3>
                    <form onSubmit={handleAnnouncement} className="space-y-2">
                      <Input
                        placeholder="Announcement Title"
                        value={announcementTitle}
                        onChange={(e) => setAnnouncementTitle(e.target.value)}
                        className="h-9 text-xs rounded-xl"
                      />
                      <Textarea
                        placeholder="Message content for attendees..."
                        value={announcementContent}
                        onChange={(e) => setAnnouncementContent(e.target.value)}
                        className="min-h-[70px] text-xs rounded-xl"
                      />
                      <Button size="sm" type="submit" disabled={submittingAnnouncement} className="rounded-xl text-xs font-bold">
                        {submittingAnnouncement ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Post Announcement"}
                      </Button>
                    </form>
                  </Card>
                )}
              </TabsContent>

              {/* Tab 2: Reviews */}
              <TabsContent value="reviews" className="space-y-5">
                <Card className="p-5 rounded-2xl border border-border space-y-3">
                  <h3 className="text-sm font-bold">Write Attendee Review</h3>
                  <form onSubmit={handleReview} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground">Rating:</span>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="text-amber-500"
                        >
                          <Star className={`w-5 h-5 ${star <= reviewRating ? "fill-amber-500" : ""}`} />
                        </button>
                      ))}
                    </div>
                    <Textarea
                      placeholder="Share your event experience..."
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="min-h-[80px] text-xs rounded-xl"
                    />
                    <Button size="sm" type="submit" disabled={submittingReview} className="rounded-xl text-xs font-bold">
                      {submittingReview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Submit Review"}
                    </Button>
                  </form>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Sidebar Column (1 Col) matching Stitch screenshot */}
          <div className="space-y-6">

            {/* Event Host Controls (Visible only to Host / Admin) */}
            {canEditOrDelete && (
              <Card className="p-5 rounded-2xl border-2 border-emerald-500/20 bg-emerald-50/10 space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold font-display text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>You are the Host of this Event</span>
                  </h3>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-600">
                    Organizer
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Manage event ticket tiers, pricing, gate check-in roster, and financial settlements in your Partner Portal.
                </p>
                <a
                  href={`${PARTNER_BASE_URL}/manage/events/edit/${event.event_id}`}
                  className="block pt-1"
                >
                  <Button className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs py-2.5 gap-2 cursor-pointer shadow-sm">
                    <Pencil className="w-3.5 h-3.5" /> Manage in Partner Portal
                  </Button>
                </a>
              </Card>
            )}

            {/* Available Tickets Widget Card */}
            <Card className="p-5 rounded-2xl border border-border shadow-sm space-y-4">
              <h3 className="text-sm font-bold font-display text-card-foreground">Available Tickets</h3>

              <div className="space-y-3">
                {event.ticket_types?.map((t) => {
                  const totalQty = t.quantity != null ? t.quantity : 10;
                  const bookedQty = t.quantity_sold ?? t.booked_count ?? 0;
                  const availQty = Math.max(0, totalQty - bookedQty);

                  return (
                    <div key={t.ticket_type_id} className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-bold text-xs block text-foreground">{t.name}</span>
                          <span className="text-[11px] text-muted-foreground">{t.description || "General Admission"}</span>
                        </div>
                        <Badge className="bg-primary/10 text-primary border-none text-[10px] font-bold">
                          {t.price === 0 ? "FREE" : `₹${t.price}`}
                        </Badge>
                      </div>
                      <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground font-medium">
                        <span>Total: <strong className="text-foreground">{totalQty}</strong></span>
                        <span>Booked: <strong className="text-purple-600 font-bold">{bookedQty}</strong></span>
                        <span>Available: <strong className="text-emerald-600 font-bold">{availQty}</strong></span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {event.status === "draft" ? (
                <Button
                  disabled
                  className="w-full rounded-xl min-h-[44px] bg-amber-500/20 text-amber-700 dark:text-amber-400 font-extrabold text-xs cursor-not-allowed opacity-90 border border-amber-500/30 flex items-center justify-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" /> Bookings Closed (Draft Event)
                </Button>
              ) : event.my_booking && getEventBookingState(event.my_booking) === "confirmed" ? (
                <div className="space-y-2 pt-1">
                  <Link to={`/user/events/my-tickets?booking_id=${event.my_booking.booking_id}`} className="block w-full">
                    <Button className="w-full rounded-xl min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md gap-2">
                      <Ticket className="w-4 h-4" /> View Ticket 🎟️ ({event.my_booking?.ticket_count || 1} {(event.my_booking?.ticket_count || 1) > 1 ? "Seats" : "Seat"} Booked)
                    </Button>
                  </Link>

                  {event.allow_booking === false || event.status === "booking_closed" ? (
                    <Button
                      disabled
                      className="w-full rounded-xl min-h-[40px] bg-blue-600/20 text-blue-600 font-bold text-xs cursor-not-allowed opacity-80"
                    >
                      Booking Closed 🔵
                    </Button>
                  ) : ((event.seats_remaining != null ? event.seats_remaining <= 0 : false) || (event.ticket_types?.length > 0 && event.ticket_types.every(t => Math.max(0, (t.quantity || 0) - (t.quantity_sold || 0)) <= 0))) ? (
                    <Button
                      disabled
                      className="w-full rounded-xl min-h-[40px] bg-muted/60 text-muted-foreground font-bold text-xs cursor-not-allowed opacity-80"
                    >
                      Sold Out (No More Tickets) 🚫
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={() => setShowBookingModal(true)}
                      className="w-full rounded-xl min-h-[40px] border-border text-foreground font-bold text-xs hover:bg-muted gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 text-primary" /> Book More Tickets
                    </Button>
                  )}
                </div>
              ) : event.allow_booking === false || event.status === "booking_closed" ? (
                <Button
                  disabled
                  className="w-full rounded-xl min-h-[44px] bg-blue-600/20 text-blue-600 font-extrabold text-xs cursor-not-allowed opacity-80"
                >
                  Booking Closed 🔵
                </Button>
              ) : ((event.seats_remaining != null ? event.seats_remaining <= 0 : false) || (event.ticket_types?.length > 0 && event.ticket_types.every(t => Math.max(0, (t.quantity || 0) - (t.quantity_sold || 0)) <= 0))) ? (
                <Button
                  disabled
                  className="w-full rounded-xl min-h-[44px] bg-muted text-muted-foreground font-extrabold text-xs cursor-not-allowed opacity-80"
                >
                  Sold Out 🚫
                </Button>
              ) : (
                <>
                  <Button
                    onClick={() => setShowBookingModal(true)}
                    className="w-full rounded-xl min-h-[44px] bg-primary text-primary-foreground font-extrabold text-xs shadow-md hover:bg-primary/90"
                  >
                    Book Ticket Pass
                  </Button>
                </>
              )}
            </Card>

          </div>
        </div>

        {/* Reviews List & Community Modules Tabs Output */}
        <div className="space-y-4 pt-2">
          {activeTab === "reviews" && (
            <div className="space-y-3">
              {event.reviews?.length === 0 ? (
                <div className="text-xs text-muted-foreground p-4 text-center">No reviews submitted yet.</div>
              ) : (
                event.reviews?.map((r) => (
                  <Card key={r.review_id} className="p-4 rounded-2xl border border-border space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{r.user_name}</span>
                      <div className="flex text-amber-500">
                        {[...Array(r.rating)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.comment}</p>
                  </Card>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      <EventBookingModal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        event={event}
        onBookingSuccess={() => fetchDetail()}
      />


      {/* 1-Click Host Profile View Modal */}
      <HostProfileModal
        hostId={event?.host_id}
        isOpen={showHostModal}
        onClose={() => setShowHostModal(false)}
      />
    </div>
  );
}
