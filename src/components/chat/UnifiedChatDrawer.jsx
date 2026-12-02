import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { closeChat } from "@/store/slices/chatSlice";
import AgencyChatDrawer from "@/components/agency/AgencyChatDrawer";

/**
 * UnifiedChatDrawer mounted at the app root / layout.
 * Listens to Redux chat.activeChat state and renders the appropriate chat experience.
 * - Agency Chat: Directly opens AgencyChatDrawer with trip/host context.
 * - Supports Historical / Read-Only mode if the trip has started.
 */
export default function UnifiedChatDrawer() {
  const dispatch = useDispatch();
  const activeChat = useSelector((state) => state.chat?.activeChat);

  if (!activeChat || !activeChat.isOpen) {
    return null;
  }

  return (
    <AgencyChatDrawer
      isOpen={Boolean(activeChat.isOpen)}
      onClose={() => dispatch(closeChat())}
      agencyName={activeChat.agencyName}
      agencyLogo={activeChat.agencyLogo}
      hostProfileId={activeChat.hostProfileId}
      tripName={activeChat.tripName}
      tripId={activeChat.tripId}
      tripPrice={activeChat.tripPrice}
      travelDate={activeChat.travelDate}
      tripStatus={activeChat.tripStatus}
      hasStarted={activeChat.hasStarted}
    />
  );
}
