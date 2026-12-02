/**
 * Activity Feed Message Generator & Formatter
 * Transforms internal activity kind/payloads into clean, human-friendly messages.
 * Prevents any internal technical database names (like 'CommunityEvent') from appearing in UI.
 */
export function formatActivityMessage(activity) {
  if (!activity) return { title: "New Activity", subtitle: "" };

  const kind = (activity.kind || "").toUpperCase();
  const userName = activity.user_name || activity.user?.name || activity.name || "Member";
  const rawMsg = activity.message || "";

  // Sanitize any accidental internal technical strings
  let cleanMsg = rawMsg.replace(/Community\s*Event/gi, "Event");

  switch (kind) {
    case "TICKET_BOOKED":
    case "BOOKING_CREATED": {
      const eventTitle = activity.event_title || extractQuotedTitle(rawMsg) || "Event";
      const isFree = activity.amount === 0 || rawMsg.toLowerCase().includes("free");
      const badgeText = isFree ? "Free Ticket" : `₹${activity.amount || 0} Paid`;
      return {
        icon: "🎟️",
        title: `${userName} booked "${eventTitle}"`,
        subtitle: `${badgeText}`,
        raw: cleanMsg,
      };
    }

    case "PAYMENT_SUCCESS": {
      const eventTitle = activity.event_title || extractQuotedTitle(rawMsg) || "Event";
      return {
        icon: "💳",
        title: `${userName} completed payment for "${eventTitle}"`,
        subtitle: `₹${activity.amount || 0} Paid`,
        raw: cleanMsg,
      };
    }

    case "MEMBER_JOINED": {
      return {
        icon: "👋",
        title: `${userName} joined the trip`,
        subtitle: "",
        raw: cleanMsg,
      };
    }

    case "POLL_CREATED": {
      return {
        icon: "📊",
        title: `${userName} created a poll`,
        subtitle: cleanMsg,
        raw: cleanMsg,
      };
    }

    case "EXPENSE_ADDED": {
      return {
        icon: "💰",
        title: `${userName} added an expense`,
        subtitle: cleanMsg,
        raw: cleanMsg,
      };
    }

    case "SOS_TRIGGERED": {
      return {
        icon: "🚨",
        title: `SOS Alert triggered by ${userName}`,
        subtitle: "Emergency assistance requested",
        raw: cleanMsg,
      };
    }

    default: {
      return {
        icon: "📌",
        title: cleanMsg || `${userName} updated trip activity`,
        subtitle: "",
        raw: cleanMsg,
      };
    }
  }
}

function extractQuotedTitle(text) {
  if (!text) return null;
  const match = text.match(/"([^"]+)"/) || text.match(/'([^']+)'/);
  return match ? match[1] : null;
}
