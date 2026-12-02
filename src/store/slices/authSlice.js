import { createSlice } from "@reduxjs/toolkit";

// Theme: "light" | "dark" | "system"
const localTheme = (() => {
  try { return localStorage.getItem("mgt_theme") || "system"; } catch { return "system"; }
})();

const initialState = {
  user: null,
  loading: true,
  theme: localTheme,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
      // Sync theme from server-side user record if present
      if (action.payload?.theme) {
        state.theme = action.payload.theme;
        try { localStorage.setItem("mgt_theme", action.payload.theme); } catch {}
      }
    },
    clearUser(state) {
      state.user = null;
    },
    setLoading(state, action) {
      state.loading = action.payload;
    },
    setTheme(state, action) {
      state.theme = action.payload;
      try { localStorage.setItem("mgt_theme", action.payload); } catch {}
    },
  },
});

export const { setUser, clearUser, setLoading, setTheme } = authSlice.actions;
export default authSlice.reducer;
