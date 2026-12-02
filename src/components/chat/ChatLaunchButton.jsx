import { useDispatch, useSelector } from "react-redux";
import { useAppNavigate } from "@/components/AppRouter";
import { openChat } from "@/store/slices/chatSlice";
import { Button } from "@/components/ui/button";
import { MessageCircle, History, Lock } from "lucide-react";
import { isTripStarted as checkTripStarted } from "@/lib/tripLifecycle";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { setPendingRedirect } from "@/lib/safeRedirect";

export default function ChatLaunchButton({
  agencyName = "Verified Travel Agency",
  agencyLogo = null,
  hostProfileId = null,
  tripName = "",
  tripId = "",
  tripPrice = null,
  travelDate = null,
  tripStatus = null,
  hasStarted = undefined,
  label = "Chat with Agency",
  variant = "outline",
  size = "sm",
  className = "",
  iconClassName = "w-3.5 h-3.5 text-primary",
  showLabel = true,
  onClick,
  onBeforeOpen,
  title = "Chat directly with agency",
  ...props
}) {
  const dispatch = useDispatch();
  const navigate = useAppNavigate();
  const { user } = useAuth();

  const convKey = `${hostProfileId || ""}_${tripId || ""}`;
  const cachedMessages = useSelector(
    (state) => state.chat?.byAgency?.[convKey]?.messages
  );
  const storedTrip = useSelector((state) => (tripId ? state.trips?.byId?.[tripId] : null));

  const effectiveTravelDate = travelDate || storedTrip?.travel_date || storedTrip?.start_date;
  const effectiveStatus = tripStatus || storedTrip?.status;

  // Determine if trip has started using existing trip lifecycle / start date
  const isTripStarted =
    hasStarted !== undefined
      ? hasStarted
      : checkTripStarted(effectiveTravelDate, effectiveStatus);

  // Check if an existing inquiry already exists (more than default initial prompt)
  const hasExistingInquiry = Array.isArray(cachedMessages) && cachedMessages.length > 0;

  // If trip has started and no previous conversation exists, new inquiry is disabled
  if (isTripStarted && !hasExistingInquiry) {
    return (
      <Button
        type="button"
        size={size}
        variant="ghost"
        disabled
        className={`rounded-xl text-xs font-semibold gap-1.5 opacity-50 cursor-not-allowed shrink-0 ${className}`}
        title="This trip has already started. New inquiries are closed."
        {...props}
      >
        <Lock className="w-3.5 h-3.5 text-muted-foreground" />
        {showLabel && <span>Inquiries Closed</span>}
      </Button>
    );
  }

  const effectiveLabel = isTripStarted ? "Inquiry History" : label;
  const effectiveTitle = isTripStarted
    ? "View past inquiry conversation (Historical)"
    : title;

  const handleClick = (e) => {
    e.stopPropagation();
    if (!user?.user_id) {
      toast.info("Please sign in to chat with the tour operator!");
      const targetUrl = tripId ? `/trips/${tripId}` : "/trips";
      setPendingRedirect(targetUrl);
      navigate(`/login?redirect=${encodeURIComponent(targetUrl)}`);
      return;
    }
    if (onBeforeOpen) {
      onBeforeOpen(e);
    }
    if (onClick) {
      onClick(e);
      return;
    }
    dispatch(
      openChat({
        agencyName,
        agencyLogo,
        hostProfileId,
        tripName,
        tripId,
        tripPrice,
        travelDate: effectiveTravelDate,
        tripStatus: effectiveStatus,
        hasStarted: isTripStarted,
      })
    );
  };

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      onClick={handleClick}
      className={`rounded-xl text-xs font-bold gap-1.5 cursor-pointer shrink-0 transition-all ${className}`}
      title={effectiveTitle}
      {...props}
    >
      {isTripStarted ? (
        <History className={iconClassName} />
      ) : (
        <MessageCircle className={iconClassName} />
      )}
      {showLabel && <span>{effectiveLabel}</span>}
    </Button>
  );
}
