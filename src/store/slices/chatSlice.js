import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  // trip_id -> { messages: [], connected: false }
  byTrip: {},
  // conv_key -> { conversationId, messages: [], lastFetchedAt: number }
  byAgency: {},
  // Active chat drawer context for instant global trigger
  activeChat: null,
};

function ensureRoom(state, tripId) {
  if (!state.byTrip[tripId]) {
    state.byTrip[tripId] = { messages: [], connected: false };
  }
  return state.byTrip[tripId];
}

function ensureAgencyRoom(state, convKey) {
  if (!state.byAgency[convKey]) {
    state.byAgency[convKey] = { conversationId: null, messages: [], lastFetchedAt: 0 };
  }
  return state.byAgency[convKey];
}

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    // ─── Group Trip Chat Reducers (Existing Flow) ──────────────────────────
    setMessages(state, action) {
      const { tripId, messages } = action.payload;
      const room = ensureRoom(state, tripId);
      room.messages = messages || [];
    },
    prependMessages(state, action) {
      const { tripId, messages } = action.payload;
      const room = ensureRoom(state, tripId);
      const existingIds = new Set(room.messages.map((m) => m.msg_id));
      const older = (messages || []).filter((m) => !existingIds.has(m.msg_id));
      room.messages = [...older, ...room.messages];
    },
    addMessage(state, action) {
      const { tripId, message } = action.payload;
      if (!message || !message.msg_id) return;
      const room = ensureRoom(state, tripId);

      // If message already exists by real msg_id, update it in place
      const existingIdx = room.messages.findIndex((m) => m.msg_id === message.msg_id);
      if (existingIdx !== -1) {
        const existing = room.messages[existingIdx];
        room.messages[existingIdx] = {
          ...existing,
          ...message,
          local_preview: existing.local_preview || message.image,
          status: "sent",
        };
        return;
      }

      // Check if incoming server message matches an optimistic temporary message
      const msgUserId = message.user_id || message.sender_id || message.userId;
      const tempIdx = room.messages.findIndex((m) => {
        if (!m.msg_id || !m.msg_id.startsWith("temp_")) return false;
        const localUserId = m.user_id || m.sender_id || m.userId;
        const isSameUser = !localUserId || !msgUserId || String(localUserId) === String(msgUserId);
        const isContentMatch =
          (m.text && message.text && m.text === message.text) ||
          (m.image && (message.image || message.image_key)) ||
          (m.local_preview && (message.image || message.image_key)) ||
          (m.audio_url && (message.audio_url || message.audio_key));
        return isSameUser && isContentMatch;
      });

      if (tempIdx !== -1) {
        const localMsg = room.messages[tempIdx];
        room.messages[tempIdx] = {
          ...message,
          local_preview: localMsg.local_preview || localMsg.image,
          status: "sent",
        };
        return;
      }

      room.messages.push(message);
    },
    updateMessage(state, action) {
      const { tripId, message } = action.payload;
      const room = ensureRoom(state, tripId);
      room.messages = room.messages.map((m) =>
        m.msg_id === message.msg_id ? { ...m, ...message } : m
      );
    },
    markDeleted(state, action) {
      const { tripId, msg_id } = action.payload;
      const room = ensureRoom(state, tripId);
      room.messages = room.messages.map((m) =>
        m.msg_id === msg_id ? { ...m, deleted: true, text: "", image: null } : m
      );
    },
    setConnected(state, action) {
      const { tripId, connected } = action.payload;
      const room = ensureRoom(state, tripId);
      room.connected = connected;
    },
    clearChat(state, action) {
      delete state.byTrip[action.payload];
    },

    // ─── Agency Chat Reducers (Instant Cached Messages) ────────────────────
    setAgencyMessages(state, action) {
      const { convKey, conversationId, messages } = action.payload;
      const room = ensureAgencyRoom(state, convKey);
      if (conversationId) room.conversationId = conversationId;
      room.messages = messages || [];
      room.lastFetchedAt = Date.now();
    },
    addAgencyMessage(state, action) {
      const { convKey, message } = action.payload;
      const room = ensureAgencyRoom(state, convKey);
      const msgId = message.id || message.message_id;
      if (room.messages.some((m) => (m.id && m.id === msgId) || (m.message_id && m.message_id === msgId))) return;
      // Replace the matching optimistic temp (temp-* with same text) once the
      // real server message arrives — prevents stale duplicates from surviving
      // in the cached room and re-driving the drawer.
      const tempIdx = room.messages.findIndex(
        (m) =>
          String(m.id).startsWith("temp-") &&
          (m.text || m.message) !== undefined &&
          (m.text || m.message) === (message.text || message.message)
      );
      if (tempIdx !== -1) {
        room.messages[tempIdx] = message;
        return;
      }
      room.messages.push(message);
    },
    updateAgencyMessage(state, action) {
      const { convKey, messageId, text } = action.payload;
      const room = ensureAgencyRoom(state, convKey);
      room.messages = room.messages.map((m) =>
        (m.id === messageId || m.message_id === messageId)
          ? { ...m, text, message: text, edited: true }
          : m
      );
    },
    deleteAgencyMessage(state, action) {
      const { convKey, messageId } = action.payload;
      const room = ensureAgencyRoom(state, convKey);
      room.messages = room.messages.filter(
        (m) => m.id !== messageId && m.message_id !== messageId
      );
    },

    // ─── Global Chat Drawer Trigger & Control ──────────────────────────────
    openChat(state, action) {
      state.activeChat = {
        isOpen: true,
        ...action.payload,
      };
    },
    closeChat(state) {
      state.activeChat = null;
    },
  },
});

export const {
  setMessages,
  prependMessages,
  addMessage,
  updateMessage,
  markDeleted,
  setConnected,
  clearChat,
  setAgencyMessages,
  addAgencyMessage,
  updateAgencyMessage,
  deleteAgencyMessage,
  openChat,
  closeChat,
} = chatSlice.actions;

export default chatSlice.reducer;
