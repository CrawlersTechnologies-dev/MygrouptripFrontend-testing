import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  // trip_id -> { connected, locations: { user_id -> {lat,lng,speed,heading,ts,name} } }
  byTrip: {},
};

function ensureRoom(state, tripId) {
  if (!state.byTrip[tripId]) {
    state.byTrip[tripId] = { connected: false, locations: {} };
  }
  return state.byTrip[tripId];
}

const liveTrackingSlice = createSlice({
  name: "liveTracking",
  initialState,
  reducers: {
    setTrackConnected(state, action) {
      const { tripId, connected } = action.payload;
      const room = ensureRoom(state, tripId);
      room.connected = !!connected;
    },
    upsertLocation(state, action) {
      const { tripId, location } = action.payload;
      const room = ensureRoom(state, tripId);
      if (location?.user_id) {
        room.locations[location.user_id] = location;
      }
    },
    removeLocation(state, action) {
      const { tripId, userId } = action.payload;
      if (state.byTrip[tripId]?.locations?.[userId]) {
        delete state.byTrip[tripId].locations[userId];
      }
    },
    clearTrackRoom(state, action) {
      delete state.byTrip[action.payload];
    },
  },
});

export const { setTrackConnected, upsertLocation, removeLocation, clearTrackRoom } = liveTrackingSlice.actions;
export default liveTrackingSlice.reducer;
