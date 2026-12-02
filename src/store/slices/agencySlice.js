import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getMyAgencyProfile } from "@/lib/api";

const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes stale time

export const fetchAgencyProfileThunk = createAsyncThunk(
  "agency/fetchProfile",
  async ({ force = false } = {}, { getState, rejectWithValue }) => {
    const authUser = getState().auth?.user;
    const currentUserId = authUser?.user_id;

    if (!currentUserId) {
      return null;
    }

    const state = getState().agency;
    const isFresh =
      state.loaded &&
      state.userId === currentUserId &&
      state.lastFetchedAt &&
      Date.now() - state.lastFetchedAt < CACHE_TTL_MS;

    if (!force && isFresh && state.data !== null) {
      return { data: state.data, userId: currentUserId };
    }

    try {
      const data = await getMyAgencyProfile();
      // Only return valid data associated with the user. Never return a fake TOUR_OPERATOR fallback for non-operators.
      return { data: data || null, userId: currentUserId };
    } catch (err) {
      return rejectWithValue(err?.response?.data || err.message);
    }
  }
);

const initialState = {
  data: null,
  userId: null,
  hostId: null,
  loading: false,
  loaded: false,
  lastFetchedAt: null,
  error: null,
};

const agencySlice = createSlice({
  name: "agency",
  initialState,
  reducers: {
    setAgencyData(state, action) {
      const payload = action.payload;
      if (payload && typeof payload === "object" && "data" in payload) {
        state.data = payload.data;
        state.userId = payload.userId || null;
        state.hostId = payload.hostId || payload.data?.host_id || null;
      } else {
        state.data = payload;
        state.userId = payload?.user_id || null;
        state.hostId = payload?.host_id || payload?.agency_id || null;
      }
      state.loaded = true;
      state.loading = false;
      state.lastFetchedAt = Date.now();
      state.error = null;
    },
    setAgencyLoading(state, action) {
      state.loading = action.payload;
    },
    setAgencyError(state, action) {
      state.error = action.payload;
      state.loading = false;
    },
    resetAgency(state) {
      state.data = null;
      state.userId = null;
      state.hostId = null;
      state.loading = false;
      state.loaded = false;
      state.lastFetchedAt = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAgencyProfileThunk.pending, (state) => {
        if (!state.loaded) {
          state.loading = true;
        }
        state.error = null;
      })
      .addCase(fetchAgencyProfileThunk.fulfilled, (state, action) => {
        const payload = action.payload;
        state.data = payload?.data || null;
        state.userId = payload?.userId || null;
        state.hostId = payload?.data?.host_id || payload?.data?.agency_id || null;
        state.loaded = true;
        state.loading = false;
        state.lastFetchedAt = Date.now();
        state.error = null;
      })
      .addCase(fetchAgencyProfileThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setAgencyData,
  setAgencyLoading,
  setAgencyError,
  resetAgency,
} = agencySlice.actions;

export default agencySlice.reducer;
