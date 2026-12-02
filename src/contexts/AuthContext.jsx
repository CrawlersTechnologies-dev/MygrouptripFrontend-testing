import { clearLegacyStoredToken, setViewerId } from "@/lib/authSession";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import { api, formatApiError } from "@/lib/api";
import {
  setUser as setUserAction,
  clearUser,
  setLoading as setLoadingAction,
} from "@/store/slices/authSlice";
import { resetStore } from "@/store/index";
import { resetAgency } from "@/store/slices/agencySlice";
import { useAppNavigate } from "@/components/AppRouter";
import { toast } from "sonner";
import { getAttributionMetadata } from "@/lib/analyticsTracker";
import { AuthModal } from "@/components/auth/AuthModal";
import { PARTNER_BASE_URL } from "@/constants";

const defaultAuthContext = {
  user: null,
  loading: false,
  sessionUnavailable: false,
  permissions: ["USER"],
  activeMode: "USER",
  setUser: () => { },
  setUserBoth: () => { },
  switchMode: () => { },
  openAuthModal: () => { },
  closeAuthModal: () => { },
  loginWithEmail: async () => { },
  loginWithGoogle: async () => { },
  loginWithApple: async () => { },
  register: async () => { },
  registerInitiate: async () => { },
  registerResendOtp: async () => { },
  registerVerifyOtp: async () => { },
  registerComplete: async () => { },
  recoverAccountSession: async () => { },
  logout: async () => { },
  refresh: async () => { },
};

const AuthContext = createContext(defaultAuthContext);

const AUTH_CHECK_ATTEMPTS = 3;

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const reduxUser = useSelector((s) => s.auth.user);
  const reduxLoading = useSelector((s) => s.auth.loading);
  // Local mirrors kept for backward compatibility with existing consumers
  const [user, setUser] = useState(reduxUser);

  // Scope client-side caches to the signed-in account (no token involved).
  useEffect(() => {
    setViewerId(user?.user_id || null);
  }, [user?.user_id]);
  const [loading, setLoading] = useState(reduxLoading);
  const [permissions, setPermissions] = useState(["USER"]);
  const [sessionUnavailable, setSessionUnavailable] = useState(false);
  const [activeMode, setActiveModeState] = useState(() =>
    typeof window !== "undefined" ? localStorage.getItem("mgt_active_mode") || "USER" : "USER"
  );
  const navigate = useAppNavigate();

  // Unified Auth Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalConfig, setAuthModalConfig] = useState({ intent: "LOGIN", onComplete: null });

  const openAuthModal = useCallback(({ intent = "LOGIN", onComplete = null } = {}) => {
    if (reduxUser?.user_id || user?.user_id) {
      if (typeof onComplete === "function") onComplete();
      return;
    }
    setAuthModalConfig({ intent, onComplete });
    setIsAuthModalOpen(true);
  }, [reduxUser, user]);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  // Switch Active Mode Helper
  const switchMode = useCallback((newMode) => {
    setActiveModeState(newMode);
    localStorage.setItem("mgt_active_mode", newMode);
    if (newMode === "HOST") {
      window.location.href = `${PARTNER_BASE_URL}/manage/events`;
    } else if (newMode === "ADMIN") {
      navigate("/admin/dashboard");
    } else {
      navigate("/user/home");
    }
  }, [navigate]);

  // Keep local mirrors in sync with redux (one-way: redux -> local)
  useEffect(() => {
    setUser(reduxUser);
    if (reduxUser) {
      // Case-insensitive role mirror (WEB-22): backend roles are uppercased
      // canonical values, but legacy/DB rows may be lowercase.
      const role = String(reduxUser.role || "").toUpperCase();
      // Backend authority for "operative host": approved/verified host via
      // direct profile or business membership (WEB-23).
      const isVerifiedHost = Boolean(reduxUser.is_verified_host);
      const perms = ["USER"];
      if (role === "ADMIN") perms.push("ADMIN");
      if (isVerifiedHost || role === "HOST" || reduxUser.host_profile || reduxUser.host_type) perms.push("HOST");
      if (["TOUR_OPERATOR", "EVENT_ORGANIZER", "EVENT_HOST"].includes(role) ||
        ["TOUR_OPERATOR", "EVENT_HOST", "EVENT_ORGANIZER"].includes(String(reduxUser.host_profile?.professional_type || "").toUpperCase())) {
        perms.push("HOST");
      }
      if (isVerifiedHost && reduxUser.is_approved_agency) perms.push("APPROVED_AGENCY");
      if (isVerifiedHost && reduxUser.is_approved_event_host) perms.push("APPROVED_EVENT_HOST");
      setPermissions(perms);
    }
  }, [reduxUser]);
  useEffect(() => {
    setLoading(reduxLoading);
  }, [reduxLoading]);

  const setUserBoth = useCallback(
    (u) => {
      setUser((prev) => {
        if (prev?.user_id && u?.user_id && prev.user_id !== u.user_id) {
          dispatch(resetAgency());
        }
        return u;
      });
      if (u) {
        dispatch(setUserAction(u));
      } else {
        dispatch(clearUser());
        dispatch(resetAgency());
      }
    },
    [dispatch],
  );

  const checkAuth = useCallback(async () => {
    if (typeof window === "undefined") return;
    // Sessions live only in the httpOnly access_token cookie (B2). A legacy
    // token left in localStorage by an older build is removed, never used.
    clearLegacyStoredToken();
    const token = null;
    if (!token) {
      try {
        const { data } = await api.get("/auth/me", {
          withCredentials: true,
          _skip401Redirect: true,
          timeout: 3000,
        });
        const userData = data.user || data;
        setUser(userData);
        dispatch(setUserAction(userData));
        if (data.permissions) setPermissions(data.permissions);
        setLoading(false);
        dispatch(setLoadingAction(false));
        return;
      } catch {
        // No cookie session either -> genuinely logged out.
      }
      setUser(null);
      setPermissions(["USER"]);
      dispatch(resetAgency());
      dispatch(resetStore());
      setLoading(false);
      dispatch(setLoadingAction(false));
      return;
    }

    try {
      let data;
      for (let attempt = 1; ; attempt++) {
        try {
          ({ data } = await api.get("/auth/me", { timeout: 5000 }));
          break;
        } catch (err) {
          const status = err?.response?.status;
          const transient = !status || status === 408 || status === 429 || status >= 500;
          if (!transient || attempt >= AUTH_CHECK_ATTEMPTS) throw err;
          await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        }
      }
      const userData = data.user || data;
      setUser(userData);
      dispatch(setUserAction(userData));
      if (data.permissions) {
        setPermissions(data.permissions);
      }
      setSessionUnavailable(false);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setSessionUnavailable(false);
        clearLegacyStoredToken();
        localStorage.removeItem("mgt_active_mode");
        setUser(null);
        setPermissions(["USER"]);
        dispatch(resetAgency());
        dispatch(resetStore());
      } else {
        // Server unreachable or erroring: the session may still be valid, so keep the token.
        setSessionUnavailable(true);
      }
    } finally {
      setLoading(false);
      dispatch(setLoadingAction(false));
    }
  }, [dispatch]);

  useEffect(() => {
    checkAuth();

    const handleAuthRevoked = () => {
      setSessionUnavailable(false);
      setUser(null);
      setPermissions(["USER"]);
      dispatch(resetAgency());
      dispatch(resetStore());
      setLoading(false);
      dispatch(setLoadingAction(false));
    };

    window.addEventListener("mgt_auth_revoked", handleAuthRevoked);
    return () => {
      window.removeEventListener("mgt_auth_revoked", handleAuthRevoked);
    };
  }, [checkAuth, dispatch]);

  const loginWithEmail = async (email, password) => {
    const meta = getAttributionMetadata();
    const { data } = await api.post("/auth/login", { email, password, ...meta });
    if (data.account_deactivation) {
      return data;
    }
    dispatch(resetStore());
    if (data.token) {
      // The backend has already set the httpOnly session cookie; nothing to store.
      joinInviteTrip();
    }
    if (data.user) {
      setUser(data.user);
      dispatch(setUserAction(data.user));
    }
    return data.user || data;
  };

  const loginWithGoogle = async (credential, extra = {}) => {
    const meta = getAttributionMetadata();
    const payload = typeof credential === "object"
      ? { ...credential, ...meta }
      : { credential, ...extra, ...meta };
    const { data } = await api.post("/auth/google", payload);
    dispatch(resetStore());
    if (data.token) {
      // The backend has already set the httpOnly session cookie; nothing to store.
      joinInviteTrip();
    }
    if (data.user) {
      setUserBoth(data.user);
    }
    return data;
  };

  const loginWithApple = async ({ credential, name, email, phone, gender, date_of_birth }) => {
    const meta = getAttributionMetadata();
    const { data } = await api.post("/auth/apple", {
      credential,
      name,
      email,
      phone,
      gender,
      date_of_birth,
      ...meta,
    });
    dispatch(resetStore());
    if (data.token) {
      // The backend has already set the httpOnly session cookie; nothing to store.
      joinInviteTrip();
    }
    if (data.user) {
      setUserBoth(data.user);
    }
    return data;
  };

  const setDirectPhone = async ({ phone, reqId, code, gender, date_of_birth }) => {
    const { data } = await api.post("/auth/phone/set-direct", { phone, reqId, code, gender, date_of_birth });
    if (data.user) {
      setUserBoth(data.user);
    }
    return data;
  };

  const register = async (email, password, name, account_type) => {
    const meta = getAttributionMetadata();
    const { data } = await api.post("/auth/register", {
      email,
      password,
      name,
      account_type,
      ...meta,
    });
    dispatch(resetStore());
    if (data.token) {
      // The backend has already set the httpOnly session cookie; nothing to store.
      joinInviteTrip();
    }
    setUser(data.user);
    dispatch(setUserAction(data.user));
    return data.user;
  };

  // -------------------- OTP-verified email registration --------------------
  // Flow (must be called in order by <Register/>):
  //   1) registerInitiate(email,name)  -> { ok } and sends OTP
  //   2) registerVerifyOtp(email,otp)  -> { registration_token }
  //   3) registerComplete(token,pw)    -> creates user; then we log in via /login
  // Splitting these keeps AuthContext ignorant of UI state (which step, etc.)
  // — the caller drives the wizard.
  const registerInitiate = async (email, name, account_type) => {
    await api.post("/auth/register/initiate", { email, name, account_type });
    return { ok: true };
  };
  const registerResendOtp = async (email) => {
    await api.post("/auth/register/resend-otp", { email });
    return { ok: true };
  };
  const registerVerifyOtp = async (email, otp) => {
    const { data } = await api.post("/auth/register/verify-otp", { email, otp });
    return data; // { registration_token }
  };
  const registerComplete = async (registration_token, password, account_type) => {
    const meta = getAttributionMetadata();
    const { data } = await api.post("/auth/register/complete", {
      registration_token,
      password,
      account_type,
      ...meta,
    });
    dispatch(resetStore());
    if (data.token) {
      // The backend has already set the httpOnly session cookie; nothing to store.
      joinInviteTrip();
    }
    setUser(data.user);
    dispatch(setUserAction(data.user));
    return data.user;
  };

  const logout = async (redirectTo = "/") => {
    try {
      await api.post("/auth/logout");
    } catch { }
    clearLegacyStoredToken();
    localStorage.removeItem("mgt_active_mode");
    localStorage.removeItem("mgt_active_business_id");
    try {
      localStorage.removeItem("mgt_redux_cache_v1");
      sessionStorage.removeItem("mgt_join_code");
      // Tab-only saved selections are private to the signed-in account.
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i);
        if (key?.startsWith("mgt_selections_v1:")) sessionStorage.removeItem(key);
      }
    } catch { }
    sessionStorage.setItem("mgt_just_logged_out", "true");
    setUser(null);
    setPermissions(["USER"]);
    setActiveModeState("USER");
    dispatch(resetAgency());
    dispatch(resetStore());
    if (redirectTo) {
      navigate(redirectTo, { replace: true });
    }
  };

  const joinInviteTrip = async () => {
    if (typeof window === "undefined") return;
    const join_code = sessionStorage.getItem("mgt_join_code");
    if (!join_code) return;
    try {
      const { data } = await api.post("/trips/join", {
        invite_code: join_code,
        vehicle_type: "Car",
      });
      toast.success(`Joined "${data.name}"`);
      navigate(`/user/trips/${data.trip_id}`, { replace: true });
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
      navigate("/user/trips", { replace: true });
    } finally {
      sessionStorage.removeItem("mgt_join_code");
    }
  };

  const recoverAccountSession = useCallback(
    (token, userData) => {
      // Recovery responses set the httpOnly session cookie server-side (B2).
      if (userData) setUserBoth(userData);
    },
    [setUserBoth]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser: setUserBoth,
        setUserBoth,
        loading,
        sessionUnavailable,
        permissions,
        activeMode,
        switchMode,
        openAuthModal,
        closeAuthModal,
        loginWithEmail,
        loginWithGoogle,
        loginWithApple,
        setDirectPhone,
        register,
        registerInitiate,
        registerResendOtp,
        registerVerifyOtp,
        registerComplete,
        recoverAccountSession,
        logout,
        refresh: checkAuth,
      }}
    >
      {children}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        intent={authModalConfig.intent}
        onSuccess={() => {
          closeAuthModal();
          if (typeof authModalConfig.onComplete === "function") {
            authModalConfig.onComplete();
          }
        }}
      />
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext) || defaultAuthContext;
