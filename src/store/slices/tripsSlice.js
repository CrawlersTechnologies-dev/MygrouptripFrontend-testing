import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "@/lib/api";

const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes cache validity

export const fetchTripsThunk = createAsyncThunk(
  "trips/fetchList",
  async ({ force = false } = {}, { getState, rejectWithValue }) => {
    const state = getState().trips;
    const isFresh =
      state.loaded &&
      state.lastFetchedAt &&
      Date.now() - state.lastFetchedAt < CACHE_TTL_MS;

    if (!force && isFresh && state.list?.length > 0) {
      return state.list;
    }

    try {
      const { data } = await api.get("/trips");
      return Array.isArray(data) ? data : data?.items || data?.trips || [];
    } catch (err) {
      return rejectWithValue(err?.response?.data || err.message);
    }
  }
);

export const fetchAgencyTripsThunk = createAsyncThunk(
  "trips/fetchAgencyList",
  async ({ force = false } = {}, { getState, rejectWithValue }) => {
    const state = getState().trips;
    const isFresh =
      state.agencyLoaded &&
      state.lastAgencyFetchedAt &&
      Date.now() - state.lastAgencyFetchedAt < CACHE_TTL_MS;

    if (!force && isFresh && state.agencyList?.length > 0) {
      return state.agencyList;
    }

    try {
      const { data } = await api.get("/agency/trips");
      return Array.isArray(data) ? data : [];
    } catch (err) {
      return rejectWithValue(err?.response?.data || err.message);
    }
  }
);

const initialState = {
  list: [],            // list of trips for the current user
  agencyList: [],      // dedicated lightweight list of agency trips
  byId: {},            // trip_id -> trip detail
  membersByTrip: {},   // trip_id -> members[]
  loading: false,
  loaded: false,
  agencyLoading: false,
  agencyLoaded: false,
  lastFetchedAt: null,
  lastAgencyFetchedAt: null,
  error: null,
};

const tripsSlice = createSlice({
  name: "trips",
  initialState,
  reducers: {
    setTripsList(state, action) {
      state.list = action.payload || [];
      state.loaded = true;
      state.loading = false;
      state.lastFetchedAt = Date.now();
      state.error = null;
      (action.payload || []).forEach((t) => {
        if (t?.trip_id) {
          state.byId[t.trip_id] = { ...(state.byId[t.trip_id] || {}), ...t };
        }
      });
    },
    setAgencyTripsList(state, action) {
      state.agencyList = action.payload || [];
      state.agencyLoaded = true;
      state.agencyLoading = false;
      state.lastAgencyFetchedAt = Date.now();
      state.error = null;
      (action.payload || []).forEach((t) => {
        if (t?.trip_id) {
          state.byId[t.trip_id] = { ...(state.byId[t.trip_id] || {}), ...t };
        }
      });
    },
    upsertTrip(state, action) {
      const t = action.payload;
      if (!t?.trip_id) return;
      state.byId[t.trip_id] = { ...(state.byId[t.trip_id] || {}), ...t };
      const idx = state.list.findIndex((x) => x.trip_id === t.trip_id);
      if (idx >= 0) state.list[idx] = { ...state.list[idx], ...t };
      const aIdx = state.agencyList.findIndex((x) => x.trip_id === t.trip_id);
      if (aIdx >= 0) state.agencyList[aIdx] = { ...state.agencyList[aIdx], ...t };
    },
    setTripMembers(state, action) {
      const { trip_id, members } = action.payload;
      state.membersByTrip[trip_id] = members || [];
    },
    setTripsLoading(state, action) {
      state.loading = action.payload;
    },
    removeTrip(state, action) {
      const tid = action.payload;
      delete state.byId[tid];
      state.list = state.list.filter((t) => t.trip_id !== tid && t.db_trip_id !== tid && t.slug !== tid);
      state.agencyList = state.agencyList.filter((t) => t.trip_id !== tid && t.db_trip_id !== tid && t.slug !== tid);
      delete state.membersByTrip[tid];
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchTripsThunk
      .addCase(fetchTripsThunk.pending, (state) => {
        if (!state.loaded && state.list.length === 0) {
          state.loading = true;
        }
        state.error = null;
      })
      .addCase(fetchTripsThunk.fulfilled, (state, action) => {
        const trips = action.payload || [];
        state.list = trips;
        state.loaded = true;
        state.loading = false;
        state.lastFetchedAt = Date.now();
        state.error = null;
        trips.forEach((t) => {
          if (t?.trip_id) {
            state.byId[t.trip_id] = { ...(state.byId[t.trip_id] || {}), ...t };
          }
        });
      })
      .addCase(fetchTripsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // fetchAgencyTripsThunk
      .addCase(fetchAgencyTripsThunk.pending, (state) => {
        if (!state.agencyLoaded && state.agencyList.length === 0) {
          state.agencyLoading = true;
        }
        state.error = null;
      })
      .addCase(fetchAgencyTripsThunk.fulfilled, (state, action) => {
        const agencyTrips = action.payload || [];
        state.agencyList = agencyTrips;
        state.agencyLoaded = true;
        state.agencyLoading = false;
        state.lastAgencyFetchedAt = Date.now();
        state.error = null;
        agencyTrips.forEach((t) => {
          if (t?.trip_id) {
            state.byId[t.trip_id] = { ...(state.byId[t.trip_id] || {}), ...t };
          }
        });
      })
      .addCase(fetchAgencyTripsThunk.rejected, (state, action) => {
        state.agencyLoading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setTripsList,
  setAgencyTripsList,
  upsertTrip,
  setTripMembers,
  setTripsLoading,
  removeTrip,
} = tripsSlice.actions;

export default tripsSlice.reducer;
