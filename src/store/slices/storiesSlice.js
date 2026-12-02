import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "@/lib/api";

const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes cache validity

export const fetchStoriesThunk = createAsyncThunk(
  "stories/fetchList",
  async ({ force = false } = {}, { getState, rejectWithValue }) => {
    const state = getState().stories;
    const isFresh =
      state.loaded &&
      state.lastFetchedAt &&
      Date.now() - state.lastFetchedAt < CACHE_TTL_MS;

    if (!force && isFresh) {
      return { items: state.items, next_cursor: state.next_cursor };
    }

    try {
      const { data } = await api.get("/stories/posts");
      const list = Array.isArray(data) ? data : data?.items || [];
      const nextCursor = data?.next_cursor || null;
      return { items: list, next_cursor: nextCursor };
    } catch (err) {
      return rejectWithValue(err?.response?.data || err.message);
    }
  }
);

const initialState = {
  items: [],
  next_cursor: null,
  loading: false,
  loaded: false,
  lastFetchedAt: null,
  loadingMore: false,
  error: null,
};

const storiesSlice = createSlice({
  name: "stories",
  initialState,
  reducers: {
    setLoading(state, action) { state.loading = action.payload; },
    setLoadingMore(state, action) { state.loadingMore = action.payload; },
    setError(state, action) { state.error = action.payload; },
    setPage(state, action) {
      state.items = action.payload.items || [];
      state.next_cursor = action.payload.next_cursor;
      state.loaded = true;
      state.loading = false;
      state.lastFetchedAt = Date.now();
    },
    appendPage(state, action) {
      const existingIds = new Set(state.items.map((x) => x.post_id));
      const newItems = (action.payload.items || []).filter((x) => !existingIds.has(x.post_id));
      state.items.push(...newItems);
      state.next_cursor = action.payload.next_cursor;
    },

    prependPost(state, action) {
      state.items.unshift(action.payload);
    },
    updatePost(state, action) {
      const p = action.payload;
      const idx = state.items.findIndex((x) => x.post_id === p.post_id);
      if (idx !== -1) state.items[idx] = { ...state.items[idx], ...p };
    },
    removePost(state, action) {
      state.items = state.items.filter((x) => x.post_id !== action.payload);
    },
    toggleLikeLocal(state, action) {
      const { post_id } = action.payload;
      const p = state.items.find((x) => x.post_id === post_id);
      if (!p) return;
      p.liked_by_me = !p.liked_by_me;
      p.like_count += p.liked_by_me ? 1 : -1;
    },
    setLikeState(state, action) {
      const { post_id, liked, like_count } = action.payload;
      const p = state.items.find((x) => x.post_id === post_id);
      if (!p) return;
      p.liked_by_me = liked;
      p.like_count = like_count;
    },
    bumpCommentCount(state, action) {
      const { post_id, by } = action.payload;
      const p = state.items.find((x) => x.post_id === post_id);
      if (p) p.comment_count = Math.max(0, p.comment_count + by);
    },
    reset(state) {
      state.items = [];
      state.next_cursor = null;
      state.loading = false;
      state.loaded = false;
      state.lastFetchedAt = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStoriesThunk.pending, (state) => {
        if (!state.loaded) {
          state.loading = true;
        }
        state.error = null;
      })
      .addCase(fetchStoriesThunk.fulfilled, (state, action) => {
        state.items = action.payload.items || [];
        state.next_cursor = action.payload.next_cursor;
        state.loaded = true;
        state.loading = false;
        state.lastFetchedAt = Date.now();
        state.error = null;
      })
      .addCase(fetchStoriesThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setLoading, setLoadingMore, setError,
  setPage, appendPage, prependPost, updatePost, removePost,
  toggleLikeLocal, setLikeState, bumpCommentCount, reset,
} = storiesSlice.actions;

export default storiesSlice.reducer;
