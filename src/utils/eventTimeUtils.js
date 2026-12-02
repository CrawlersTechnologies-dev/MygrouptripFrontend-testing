/**
 * Dynamically calculates user-friendly relative start time text for events.
 * Examples:
 * - "Starts Today, 6:00 PM"
 * - "Starts Tomorrow, 10:30 AM"
 * - "Starts in 5 days"
 * - "Live Now"
 * - "Completed"
 */
export function formatEventStartTime(startDateStr, startTimeStr = "09:00", endDateStr = null) {
  if (!startDateStr) return "Schedule TBA";

  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const [year, month, day] = startDateStr.split("-").map(Number);
    if (!year || !month || !day) return `${startDateStr} ${startTimeStr}`;

    const eventDate = new Date(year, month - 1, day);
    const diffTime = eventDate.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 3600 * 24));

    // Format time to 12-hour AM/PM format (e.g. 06:00 -> 6:00 AM)
    let formattedTime = startTimeStr;
    if (startTimeStr.includes(":")) {
      const [hStr, mStr] = startTimeStr.split(":");
      let h = parseInt(hStr, 10);
      const m = mStr || "00";
      const ampm = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
      formattedTime = `${h}:${m} ${ampm}`;
    }

    if (diffDays === 0) {
      return `Starts Today, ${formattedTime}`;
    }
    if (diffDays === 1) {
      return `Starts Tomorrow, ${formattedTime}`;
    }
    if (diffDays > 1 && diffDays <= 7) {
      return `Starts in ${diffDays} days`;
    }
    if (diffDays > 7) {
      return `Starts ${startDateStr}`;
    }
    if (diffDays < 0) {
      if (endDateStr) {
        const [eY, eM, eD] = endDateStr.split("-").map(Number);
        const endEventDate = new Date(eY, eM - 1, eD);
        if (endEventDate >= today) {
          return "Live Now";
        }
      }
      return "Completed";
    }

    return `Starts ${startDateStr}`;
  } catch (err) {
    return `${startDateStr} ${startTimeStr}`;
  }
}
