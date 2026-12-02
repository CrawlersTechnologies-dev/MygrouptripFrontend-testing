import { configureStore, combineReducers } from "@reduxjs/toolkit";
import authReducer from "@/store/slices/authSlice";
import tripsReducer from "@/store/slices/tripsSlice";
import chatReducer from "@/store/slices/chatSlice";
import notificationsReducer from "@/store/slices/notificationsSlice";
import liveTrackingReducer from "@/store/slices/liveTrackingSlice";
import storiesReducer from "@/store/slices/storiesSlice";
import agencyReducer from "@/store/slices/agencySlice";

// Clean up legacy localStorage Redux cache
try {
  localStorage.removeItem("mgt_redux_cache_v1");
} catch {
  // no-op
}

export const RESET_STORE_ACTION = "app/resetStore";
export const resetStore = () => ({ type: RESET_STORE_ACTION });

const appReducer = combineReducers({
  auth: authReducer,
  trips: tripsReducer,
  chat: chatReducer,
  notifications: notificationsReducer,
  liveTracking: liveTrackingReducer,
  stories: storiesReducer,
  agency: agencyReducer,
});

const rootReducer = (state, action) => {
  if (action.type === RESET_STORE_ACTION) {
    // Preserve local theme if set, reset all slice states to clean initial state
    const theme = state?.auth?.theme;
    state = undefined;
    if (theme) {
      state = { auth: { user: null, loading: false, theme } };
    }
  }
  return appReducer(state, action);
};

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefault) =>
    getDefault({
      serializableCheck: false,
    }),
});


