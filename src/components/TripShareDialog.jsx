import { useState, useMemo } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FaWhatsapp, FaInstagram, FaTelegramPlane, FaFacebookMessenger } from "react-icons/fa";
import { FiCopy, FiCheck, FiShare2, FiSmartphone } from "react-icons/fi";
import {
  copyInviteLink,
  copyText,
  shareToWhatsApp,
  shareToTelegram,
  shareToMessenger,
  shareToInstagram,
  nativeShare,
} from "@/lib/shareHelpers";
import { getPublicTripUrl } from "@/lib/utils";

/**
 * TripShareDialog — invite/share sheet for a trip.
 * Compatible with mobile and web:
 *  - Generates universal join link: https://staging.mygrouptrip.in/join?code=XYZ
 *  - QR code encodes universal join link (so phone cameras or app scanners open directly)
 *  - Works whether passed { trip } or { tripId, tripName, inviteCode }
 */
export default function TripShareDialog({
  open,
  onOpenChange,
  trip,
  tripId,
  tripName,
  inviteCode: directInviteCode,
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const effectiveInviteCode = useMemo(() => {
    return (
      directInviteCode ||
      trip?.invite_code ||
      trip?.inviteCode ||
      trip?.code ||
      ""
    ).trim().toUpperCase();
  }, [directInviteCode, trip]);

  const effectiveTripName = useMemo(() => {
    return tripName || trip?.name || trip?.title || "MyGroupTrip";
  }, [tripName, trip]);

  const inviteUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    if (effectiveInviteCode) {
      return `${window.location.origin}/join?code=${encodeURIComponent(effectiveInviteCode)}`;
    }
    if (trip) {
      const publicPath = getPublicTripUrl(trip);
      if (publicPath && publicPath !== "/trips" && publicPath !== "/community-trips") {
        return `${window.location.origin}${publicPath}`;
      }
    }
    const tid = tripId || trip?.public_trip_id || trip?.slug || trip?.trip_id || trip?.id;
    if (tid) {
      return `${window.location.origin}/user/trips/${tid}/overview`;
    }
    return window.location.href;
  }, [trip, effectiveInviteCode, tripId]);

  const inviteMessage = useMemo(() => {
    if (effectiveInviteCode) {
      return [
        `Join my trip "${effectiveTripName}" on MyGroupTrip! 🚗✨`,
        '',
        `Invite Code: ${effectiveInviteCode}`,
        '',
        'Tap the link to join directly in app or web:',
        inviteUrl,
      ].join('\n');
    }
    return `Join my trip "${effectiveTripName}" on MyGroupTrip!\n${inviteUrl}`;
  }, [effectiveTripName, effectiveInviteCode, inviteUrl]);

  const handleCopyCode = async () => {
    if (!effectiveInviteCode) return;
    await copyText(effectiveInviteCode, "Invite code");
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = async () => {
    if (!inviteUrl) return;
    await copyInviteLink(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const canNativeShare = typeof navigator !== "undefined" && !!navigator.share;

  const shareActions = [
    {
      key: "whatsapp",
      label: "WhatsApp",
      icon: FaWhatsapp,
      wrapperClass: "bg-[#25D366] text-white hover:shadow-[#25D366]/50",
      onClick: () => shareToWhatsApp(inviteUrl, inviteMessage),
    },
    {
      key: "instagram",
      label: "Instagram",
      icon: FaInstagram,
      wrapperClass: "bg-white border border-neutral-200 hover:shadow-neutral-300",
      iconGradient: true,
      onClick: () => shareToInstagram(inviteUrl),
    },
    {
      key: "telegram",
      label: "Telegram",
      icon: FaTelegramPlane,
      wrapperClass: "bg-[#229ED9] text-white hover:shadow-[#229ED9]/50",
      onClick: () => shareToTelegram(inviteUrl, inviteMessage),
    },
    {
      key: "messenger",
      label: "Messenger",
      icon: FaFacebookMessenger,
      wrapperClass: "bg-[#0084FF] text-white hover:shadow-[#0084FF]/50",
      onClick: () => shareToMessenger(inviteUrl),
    },
    {
      key: "copy",
      label: "Copy Link",
      icon: FiCopy,
      wrapperClass: "bg-neutral-100 text-neutral-700 hover:shadow-neutral-300",
      onClick: handleCopyLink,
    },
    ...(canNativeShare
      ? [{
        key: "share",
        label: "Share",
        icon: FiShare2,
        wrapperClass: "bg-[#002FA7] text-white hover:shadow-[#002FA7]/50",
        onClick: () =>
          nativeShare({
            title: `Join ${effectiveTripName}`,
            text: inviteMessage,
            url: inviteUrl,
          }),
      }]
      : []),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] sm:w-full max-w-md rounded-2xl shadow-xl p-0 overflow-hidden max-h-[90vh] overflow-y-auto scroll-thin">
        <div className="p-5 sm:p-6 pb-3 sm:pb-4">
          <DialogHeader>
            <DialogTitle className="font-display text-xl sm:text-2xl font-black tracking-tight text-center truncate">
              {effectiveTripName}
            </DialogTitle>
            <p className="text-xs sm:text-sm text-muted-foreground text-center mt-1">
              Scan with phone camera or share the link to join on mobile & web
            </p>
          </DialogHeader>
        </div>

        <div className="px-5 sm:px-6 space-y-4 sm:space-y-5 pb-5 sm:pb-6">
          {/* QR + invite code */}
          <Card className="border-neutral-200 shadow-none p-4 sm:p-6 flex flex-col items-center gap-3 sm:gap-4 bg-gradient-to-b from-white to-neutral-50/50">
            <div className="p-3.5 bg-white rounded-2xl border border-neutral-100 shadow-md flex items-center justify-center">
              {inviteUrl || effectiveInviteCode ? (
                <QRCodeSVG
                  value={inviteUrl || effectiveInviteCode}
                  size={170}
                  level="M"
                  includeMargin={true}
                  className="w-40 h-40"
                />
              ) : (
                <div className="w-40 h-40 flex items-center justify-center text-muted-foreground text-xs">
                  Generating QR Code...
                </div>
              )}
            </div>

            <div className="text-center w-full">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1.5">
                <FiSmartphone className="w-3.5 h-3.5 text-primary" />
                Invite Code
              </div>
              <div
                className="font-mono text-2xl sm:text-3xl font-black tracking-[0.2em] mt-1 text-[#002FA7] select-all"
                data-testid="invite-code-display"
              >
                {effectiveInviteCode || "LINK SHARED"}
              </div>
            </div>

            {/* Quick Actions inside Card */}
            <div className="flex gap-2 w-full pt-1">
              {effectiveInviteCode && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopyCode}
                  className="flex-1 h-9 rounded-xl text-xs font-semibold"
                >
                  {copiedCode ? (
                    <>
                      <FiCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Copied Code!
                    </>
                  ) : (
                    <>
                      <FiCopy className="w-3.5 h-3.5 mr-1" /> Copy Code
                    </>
                  )}
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCopyLink}
                className="flex-1 h-9 rounded-xl text-xs font-semibold"
              >
                {copiedLink ? (
                  <>
                    <FiCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Copied Link!
                  </>
                ) : (
                  <>
                    <FiCopy className="w-3.5 h-3.5 mr-1" /> Copy Link
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Share section — icon-only circular buttons */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 text-center sm:text-left">
              Share directly via
            </div>
            <div className="grid grid-cols-4 xs:grid-cols-5 sm:grid-cols-6 gap-3 justify-items-center">
              {shareActions.map(({ key, label, icon: Icon, wrapperClass, iconGradient, onClick }) => (
                <button
                  key={key}
                  type="button"
                  onClick={onClick}
                  aria-label={`Share via ${label}`}
                  title={label}
                  className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0
                    transition-all duration-200 hover:scale-105 active:scale-95 hover:shadow-lg
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-[#002FA7] focus-visible:ring-offset-2
                    ${wrapperClass}`}
                >
                  <Icon
                    className="w-5 h-5 sm:w-6 sm:h-6"
                    style={iconGradient ? { fill: "url(#instagram-brand-gradient)" } : undefined}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* SVG-native gradient definition for Instagram icon */}
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <linearGradient id="instagram-brand-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f9ce34" />
              <stop offset="50%" stopColor="#ee2a7b" />
              <stop offset="100%" stopColor="#6228d7" />
            </linearGradient>
          </defs>
        </svg>
      </DialogContent>
    </Dialog>
  );
}