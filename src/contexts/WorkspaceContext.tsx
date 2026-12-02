import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useAppNavigate } from "@/components/AppRouter";
import { useSelector, useDispatch } from "react-redux";
import { useAuth } from "./AuthContext";
import { api } from "@/lib/api";
import { fetchAgencyProfileThunk } from "@/store/slices/agencySlice";
import { isApprovedTravelAgency, resolveAgencyHostId } from "@/lib/authNavigation";
import { PARTNER_BASE_URL } from "@/constants";
import type { Business, BusinessMemberRole } from "@/types/business";

export interface UserBusinessMembership {
  membership_id: string;
  role: BusinessMemberRole;
  status: "ACTIVE" | "INVITED" | "SUSPENDED";
  business: {
    business_id: string;
    business_category?: string;
    display_name: string | null;
    legal_business_name: string | null;
    professional_type: string | null;
    status: string;
    logo_url: string | null;
    city: string | null;
    state: string | null;
    country: string;
  };
}

export type ActiveWorkspaceType = "PERSONAL" | "BUSINESS";

export interface WorkspaceContextType {
  activeWorkspace: ActiveWorkspaceType;
  memberships: UserBusinessMembership[];
  activeBusiness: UserBusinessMembership["business"] | null;
  activeRole: BusinessMemberRole | null;
  isOwner: boolean;
  isAdmin: boolean;
  isTourOperator: boolean;
  isEventOrganizer: boolean;
  isBusiness: boolean;
  canManageTeam: boolean;
  canManageTours: boolean;
  canManageFinance: boolean;
  isApprovedAgency: boolean;

  agencyHostId: string | null;
  agencyProfile: any;
  loadingAgency: boolean;
  showApprovalModal: boolean;
  setShowApprovalModal: (show: boolean) => void;
  switchWorkspace: (businessId: string | null) => void;
  switchToAgency: () => void;
  switchToPersonal: () => void;
  handleAcknowledgeApproval: () => void;
  reloadMemberships: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useAppNavigate();
  const location = useLocation();

  // Read authoritative Agency Profile from Redux store, strictly user-scoped
  const reduxAgency = useSelector((s: any) => s.agency?.data);
  const reduxAgencyUserId = useSelector((s: any) => s.agency?.userId);
  const loadingAgency = useSelector((s: any) => Boolean(s.agency?.loading));
  const userScopedAgency =
    user && ((reduxAgencyUserId && reduxAgencyUserId === user.user_id) || (reduxAgency && reduxAgency.user_id === user.user_id))
      ? reduxAgency
      : null;

  const isApprovedAgency = isApprovedTravelAgency(user, userScopedAgency);
  const agencyHostId = resolveAgencyHostId(user, userScopedAgency);

  const isOperatorRoute =
    location.pathname.startsWith("/agency/manage") ||
    (location.pathname.startsWith("/agency/") && location.pathname.includes("/manage"));

  const [activeWorkspace, setActiveWorkspace] = useState<ActiveWorkspaceType>(() => {
    return isOperatorRoute ? "BUSINESS" : "PERSONAL";
  });

  const [memberships, setMemberships] = useState<UserBusinessMembership[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(() => {
    return agencyHostId || null;
  });

  const [hasSeenApprovalModal, setHasSeenApprovalModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  // Fetch all business memberships for multi-tenancy workspace switching
  const reloadMemberships = useCallback(async () => {
    if (!user) {
      setMemberships([]);
      return;
    }

    try {
      // Use the shared axios instance so the session cookie and base
      // URL are handled consistently (WEB-12). The relative fetch + `token` key
      // previously hit the wrong origin and attached no authorization.
      const response = await api.get("/business/memberships/my");

      // Only accept a real list: a misconfigured API URL returns an HTML page here,
      // which used to crash the whole site with "memberships.find is not a function".
      if (Array.isArray(response.data)) {
        const data: UserBusinessMembership[] = response.data;
        setMemberships(data);

        // Auto-select first active business if none selected yet
        if (!activeBusinessId && data.length > 0) {
          setActiveBusinessId(data[0].business.business_id);
          setActiveWorkspace("BUSINESS");
        }
      }
    } catch {
      // Graceful fallback to legacy agency host if offline or unauthenticated
    }
  }, [user, activeBusinessId]);



  useEffect(() => {
    reloadMemberships();
  }, [reloadMemberships]);

  // Derive active business membership details
  const activeMembership =
    memberships.find((m) => m.business.business_id === activeBusinessId) ||
    memberships[0] ||
    null;

  const activeBusiness = activeMembership?.business || null;
  const activeRole: BusinessMemberRole | null = activeMembership?.role || (isApprovedAgency ? "OWNER" : null);

  const isOwner = activeRole === "OWNER";
  const isAdmin = isOwner || activeRole === "ADMIN";
  const isTourOperator =
    activeBusiness?.business_category === "TOUR_OPERATOR" ||
    isApprovedAgency ||
    user?.host_profile?.professional_type === "TOUR_OPERATOR" ||
    user?.professional_type === "TOUR_OPERATOR" ||
    user?.host_type === "business";
  const isEventOrganizer =
    activeBusiness?.business_category === "EVENT_ORGANIZER" ||
    user?.host_profile?.professional_type === "EVENT_HOST" ||
    user?.host_profile?.professional_type === "EVENT_ORGANIZER" ||
    Boolean(user?.is_approved_event_host) ||
    user?.professional_type === "EVENT_ORGANIZER";
  // A business identity that is not one of the two specialised categories.
  // `Profile.jsx` reads this as the catch-all behind its "Business" badge, so it
  // must exclude the categories that already have their own label; it used to be
  // destructured from this context but never provided here, which left the branch
  // permanently falsy rather than obviously broken.
  const isBusiness =
    (Boolean(activeBusiness) || user?.host_type === "business") &&
    !isTourOperator &&
    !isEventOrganizer;

  const canManageTeam = isOwner || activeRole === "ADMIN";
  const canManageTours = isOwner || activeRole === "ADMIN" || activeRole === "MANAGER";
  const canManageFinance = isOwner || activeRole === "ADMIN" || activeRole === "FINANCE";


  // Revalidate agency profile on mount
  useEffect(() => {
    if (user && (agencyHostId || user.professional_type === "TOUR_OPERATOR" || user.host_type === "business")) {


      dispatch(fetchAgencyProfileThunk() as any);
    }
  }, [user, agencyHostId, dispatch]);

  // Trigger celebration modal when agency is approved and not yet acknowledged
  useEffect(() => {
    if (isApprovedAgency && !hasSeenApprovalModal) {
      setShowApprovalModal(true);
    }
  }, [isApprovedAgency, hasSeenApprovalModal]);

  // Switch workspace
  const switchWorkspace = useCallback(
    (businessId: string | null) => {
      if (businessId) {
        setActiveBusinessId(businessId);
        setActiveWorkspace("BUSINESS");
        window.location.href = `${PARTNER_BASE_URL}/manage/dashboard`;
      } else {
        setActiveBusinessId(null);
        setActiveWorkspace("PERSONAL");
        navigate("/user/trips");
      }
    },
    [navigate]
  );

  const switchToAgency = useCallback(() => {
    switchWorkspace(activeBusinessId || agencyHostId || (memberships[0]?.business.business_id ?? null));
  }, [switchWorkspace, activeBusinessId, agencyHostId, memberships]);

  const switchToPersonal = useCallback(() => {
    switchWorkspace(null);
  }, [switchWorkspace]);

  const handleAcknowledgeApproval = useCallback(() => {
    setHasSeenApprovalModal(true);
    setShowApprovalModal(false);
    switchToAgency();
  }, [switchToAgency]);

  // Sync activeWorkspace with URL route location
  useEffect(() => {
    if (isOperatorRoute) {
      if (activeWorkspace !== "BUSINESS") {
        setActiveWorkspace("BUSINESS");
      }
    } else if (location.pathname.startsWith("/app")) {
      if (activeWorkspace !== "PERSONAL") {
        setActiveWorkspace("PERSONAL");
      }
    }
  }, [isOperatorRoute, location.pathname, activeWorkspace]);

  const value: WorkspaceContextType = {
    activeWorkspace,
    memberships,
    activeBusiness,
    activeRole,
    isOwner,
    isAdmin,
    isTourOperator,
    isEventOrganizer,
    isBusiness,
    canManageTeam,
    canManageTours,
    canManageFinance,
    isApprovedAgency,

    agencyHostId: activeBusinessId || agencyHostId,
    agencyProfile: reduxAgency,
    loadingAgency,
    showApprovalModal,
    setShowApprovalModal,
    switchWorkspace,
    switchToAgency,
    switchToPersonal,
    handleAcknowledgeApproval,
    reloadMemberships,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

const defaultWorkspaceContext: WorkspaceContextType = {
  activeWorkspace: "PERSONAL",
  memberships: [],
  activeBusiness: null,
  activeRole: null,
  isOwner: false,
  isAdmin: false,
  isTourOperator: false,
  isEventOrganizer: false,
  isBusiness: false,
  canManageTeam: false,
  canManageTours: false,
  canManageFinance: false,
  isApprovedAgency: false,
  agencyHostId: null,
  agencyProfile: null,
  loadingAgency: false,
  showApprovalModal: false,
  setShowApprovalModal: () => { },
  switchWorkspace: () => { },
  switchToAgency: () => { },
  switchToPersonal: () => { },
  handleAcknowledgeApproval: () => { },
  reloadMemberships: async () => { },
};

export function useWorkspace(): WorkspaceContextType {
  const context = useContext(WorkspaceContext);
  return context || defaultWorkspaceContext;
}
