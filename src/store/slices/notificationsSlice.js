import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: [],
  unread: 0,
  connected: false,
};

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    setNotifications(state, action) {
      const payload = action.payload;
      if (Array.isArray(payload)) {
        state.items = payload;
      } else if (Array.isArray(payload?.items)) {
        state.items = payload.items;
      } else if (Array.isArray(payload?.notifications)) {
        state.items = payload.notifications;
      } else if (Array.isArray(payload?.data)) {
        state.items = payload.data;
      } else {
        state.items = [];
      }
    },
    setUnread(state, action) {
      state.unread = typeof action.payload === "number" ? action.payload : 0;
    },
    addNotification(state, action) {
      const n = action.payload;
      if (!n?.notif_id) return;
      if (!Array.isArray(state.items)) state.items = [];
      if (state.items.some((x) => x.notif_id === n.notif_id)) return;
      state.items.unshift(n);
      if (!n.read) state.unread += 1;
    },
    markRead(state, action) {
      const id = action.payload;
      if (!Array.isArray(state.items)) state.items = [];
      let changed = false;
      state.items = state.items.map((n) => {
        if (n.notif_id === id && !n.read) { changed = true; return { ...n, read: true }; }
        return n;
      });
      if (changed) state.unread = Math.max(0, state.unread - 1);
    },
    markAllRead(state) {
      if (!Array.isArray(state.items)) state.items = [];
      state.items = state.items.map((n) => ({ ...n, read: true }));
      state.unread = 0;
    },
    setNotifConnected(state, action) {
      state.connected = !!action.payload;
    },
  },
});

export const {
  setNotifications,
  setUnread,
  addNotification,
  markRead,
  markAllRead,
  setNotifConnected,
} = notificationsSlice.actions;
export default notificationsSlice.reducer;
