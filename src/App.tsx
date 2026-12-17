import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Check,
  Compass,
  PlusCircle,
  SlidersHorizontal,
  UserPlus,
  WarningCircle,
} from '@phosphor-icons/react';
import { X } from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { AnimatedModal } from './components/AnimatedModal';
import { AnimatedVnd } from './components/AnimatedVnd';
import { CreateRoomWizard } from './components/CreateRoomWizard';
import { LoginPage } from './components/LoginPage';
import {
  GuidePage,
  LegalPage,
  NotFoundPage,
  PricingPage,
  UseCasePage,
} from './components/ContentPages';
import { ExpenseList } from './components/ExpenseList';
import { GuestPayView } from './components/GuestPayView';
import { HistorySquadsModal } from './components/HistorySquadsModal';
import { InviteRoomModal } from './components/InviteRoomModal';
import { LandingPage } from './components/LandingPage';
import { MemberManager } from './components/MemberManager';
import { ProModal } from './components/ProModal';
import { SpotlightOnboarding, type TourStepId } from './components/SpotlightOnboarding';
import { RoomJoinWizard } from './components/RoomJoinWizard';
import { SettlementBoard } from './components/SettlementBoard';
import { TopBar } from './components/TopBar';
import { ZaloSummaryCard } from './components/ZaloSummaryCard';
import { createEmptySession } from './data/presets';
import { findUseCaseBySlug } from './data/seoPages';
import { useAuth } from './hooks/useAuth';
import {
  deleteCloudRoom,
  deleteCloudSquad,
  fetchCloudRooms,
  fetchCloudSquads,
  fetchRoomByShareCode,
  mergeLocalAndCloudSessions,
  mergeLocalAndCloudSquads,
  upsertCloudRoom,
  upsertCloudSquad,
} from './lib/cloudDb';
import { formatZaloSummaryText } from './lib/export';
import { clearLicense, getStoredLicense } from './lib/license';
import { DRAWER_VARIANTS, EASE_IN_FAST, EASE_OUT_EXPO, SPRING_CRISP } from './lib/motion';
import { applyRouteSeo, normalizePath } from './lib/seo';
import { calculateSettlement } from './lib/settlement';
import {
  buildRoomInviteUrl,
  buildShareUrl,
  decodeContributionHash,
  decodeRoomInviteHash,
  decodeSessionFromHash,
  mergeGuestContribution,
} from './lib/shareUrl';
import {
  deleteSavedSession,
  deleteSavedSquad,
  loadActiveSession,
  loadSavedSessions,
  loadSavedSquads,
  saveActiveSession,
  saveSessionToHistory,
  saveSquad,
} from './lib/storage';
import { applyTheme, getInitialTheme, type ThemeMode } from './lib/theme';
import { formatVnd } from './lib/vietqr';
import type {
  Expense,
  GuestContribution,
  Member,
  RoundingStep,
  SavedSquad,
  SplitSession,
} from './types/split';

interface HashRouteState {
  mode: 'none' | 'pay' | 'join' | 'reply';
  session: SplitSession | null;
  contribution: GuestContribution | null;
  error: string | null;
}

function parseHashRoute(rawHash: string): HashRouteState {
  if (rawHash.includes('join=')) {
    const decoded = decodeRoomInviteHash(rawHash);
    return {
      mode: 'join',
      session: decoded.session,
      contribution: null,
      error: decoded.error,
    };
  }
  if (rawHash.includes('r=')) {
    const decoded = decodeContributionHash(rawHash);
    return {
      mode: 'reply',
      session: null,
      contribution: decoded.contribution,
      error: decoded.error,
    };
  }
  if (rawHash.includes('s=')) {
    const decoded = decodeSessionFromHash(rawHash);
    return {
      mode: 'pay',
      session: decoded.session,
      contribution: null,
      error: decoded.error,
    };
  }
  return { mode: 'none', session: null, contribution: null, error: null };
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [session, setSession] = useState<SplitSession>(() => {
    const saved = loadActiveSession();
    const isLegacyEmptyMock =
      saved &&
      saved.expenses.length === 0 &&
      saved.title === 'Buổi đi chơi mới' &&
      saved.members.length === 3 &&
      saved.members.map((m) => m.name).join(',') === 'Minh,Hùng,Lan';

    if (saved && !saved.id.startsWith('preset-') && !isLegacyEmptyMock) {
      return saved;
    }
    return createEmptySession();
  });
  const [licenseKey, setLicenseKey] = useState<string | null>(() => getStoredLicense());
  const [savedSquads, setSavedSquads] = useState<SavedSquad[]>(() => loadSavedSquads());
  const [savedSessions, setSavedSessions] = useState<SplitSession[]>(() =>
    loadSavedSessions(),
  );

  const [hashState, setHashState] = useState<HashRouteState>(() =>
    parseHashRoute(typeof window !== 'undefined' ? window.location.hash : ''),
  );
  const [pendingReply, setPendingReply] = useState<GuestContribution | null>(() =>
    hashState.mode === 'reply' ? hashState.contribution : null,
  );

  const [previewGuestMode, setPreviewGuestMode] = useState(false);
  const [previewJoinMode, setPreviewJoinMode] = useState(false);
  const [wizardInitialTitle, setWizardInitialTitle] = useState<string | undefined>(undefined);
  const [previousAppPath, setPreviousAppPath] = useState<string>('/');
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    if (window.location.hash === '#app') return '/chia-tien';
    if (window.location.hash === '#new') return '/tao-phong';
    return normalizePath(window.location.pathname);
  });
  const [mobileTab, setMobileTab] = useState<'members' | 'expenses' | 'settle'>(() =>
    session.expenses.length > 0 ? 'settle' : 'members',
  );
  const [openComposerSignal, setOpenComposerSignal] = useState(0);
  const [editingRoomMeta, setEditingRoomMeta] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showZaloCardModal, setShowZaloCardModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [guestBannerDismissed, setGuestBannerDismissed] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [focusedMemberId, setFocusedMemberId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [roomShareCodes, setRoomShareCodes] = useState<Record<string, string>>({});
  const [liveCloudSession, setLiveCloudSession] = useState<SplitSession | null>(null);
  const [liveCloudError, setLiveCloudError] = useState<string | null>(null);
  const [liveCloudLoading, setLiveCloudLoading] = useState(false);

  const auth = useAuth();

  // Calculating animation state
  const [calcRunId, setCalcRunId] = useState(0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcStepIndex, setCalcStepIndex] = useState(0);
  const calcTimersRef = useRef<number[]>([]);

  const isPro = Boolean(licenseKey) || Boolean(auth.profile?.isPro);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (auth.authError) {
      notify(auth.authError);
      auth.clearAuthError();
    }
  }, [auth.authError, auth.clearAuthError, notify]);

  const clearCalcTimers = useCallback(() => {
    for (const id of calcTimersRef.current) {
      window.clearTimeout(id);
    }
    calcTimersRef.current = [];
  }, []);

  const triggerCalculate = useCallback(
    (scrollToSettlement = false) => {
      clearCalcTimers();
      setMobileTab('settle');
      if (scrollToSettlement) {
        window.setTimeout(() => {
          document
            .getElementById('settlement-section')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
      }

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduced) {
        setIsCalculating(false);
        setCalcRunId((prev) => prev + 1);
        return;
      }

      setIsCalculating(true);
      setCalcStepIndex(0);

      const t1 = window.setTimeout(() => setCalcStepIndex(1), 260);
      const t2 = window.setTimeout(() => setCalcStepIndex(2), 520);
      const t3 = window.setTimeout(() => {
        setIsCalculating(false);
        setCalcRunId((prev) => prev + 1);
      }, 780);
      calcTimersRef.current = [t1, t2, t3];
    },
    [clearCalcTimers],
  );

  useEffect(() => {
    return () => clearCalcTimers();
  }, [clearCalcTimers]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    saveActiveSession(session);
  }, [session]);

  useEffect(() => {
    const syncFromLocation = () => {
      const rawHash = window.location.hash;
      const nextHash = parseHashRoute(rawHash);
      setHashState(nextHash);
      if (nextHash.mode === 'reply' && nextHash.contribution) {
        setPendingReply(nextHash.contribution);
      }
      if (rawHash === '#app') {
        setCurrentPath('/chia-tien');
      } else if (rawHash === '#new') {
        setCurrentPath('/tao-phong');
      } else {
        setCurrentPath(normalizePath(window.location.pathname));
      }
    };

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  useEffect(() => {
    if (hashState.mode === 'none' && !previewGuestMode && !previewJoinMode) {
      applyRouteSeo(currentPath);
    }
  }, [currentPath, hashState.mode, previewGuestMode, previewJoinMode]);

  // Cloud sync on sign in: merge local + Postgres squads and rooms
  useEffect(() => {
    const userId = auth.user?.id;
    if (!userId) return;
    let active = true;

    Promise.all([fetchCloudSquads(userId), fetchCloudRooms(userId)]).then(
      ([cloudSquads, cloudRooms]) => {
        if (!active) return;
        setRoomShareCodes((prev) => ({ ...prev, ...cloudRooms.shareCodes }));

        const mergedSquads = mergeLocalAndCloudSquads(loadSavedSquads(), cloudSquads);
        setSavedSquads(mergedSquads);
        const cloudSquadIds = new Set(cloudSquads.map((s) => s.id));
        for (const sq of mergedSquads) {
          if (!cloudSquadIds.has(sq.id)) {
            upsertCloudSquad(userId, sq);
          }
        }

        const mergedSessions = mergeLocalAndCloudSessions(
          loadSavedSessions(),
          cloudRooms.sessions,
        );
        setSavedSessions(mergedSessions);
        const cloudRoomIds = new Set(cloudRooms.sessions.map((r) => r.id));
        for (const rm of mergedSessions) {
          if (!cloudRoomIds.has(rm.id)) {
            upsertCloudRoom(userId, rm).then((code) => {
              if (code && active) {
                setRoomShareCodes((prev) => ({ ...prev, [rm.id]: code }));
              }
            });
          }
        }
      },
    );

    return () => {
      active = false;
    };
  }, [auth.user?.id]);

  // Debounced auto-save active room to PostgreSQL when signed in
  useEffect(() => {
    const userId = auth.user?.id;
    if (!userId) return;
    if (session.members.length === 0 && session.expenses.length === 0) return;

    const timer = window.setTimeout(() => {
      upsertCloudRoom(userId, session, roomShareCodes[session.id]).then((code) => {
        if (code && !roomShareCodes[session.id]) {
          setRoomShareCodes((prev) => ({ ...prev, [session.id]: code }));
        }
      });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [auth.user?.id, roomShareCodes, session]);

  // Live short /p/<shareCode> route lookup from PostgreSQL
  const liveShareCode = currentPath.startsWith('/p/')
    ? currentPath.slice('/p/'.length).split('/')[0]
    : '';

  useEffect(() => {
    if (!liveShareCode) {
      setLiveCloudSession(null);
      setLiveCloudError(null);
      setLiveCloudLoading(false);
      return;
    }

    let active = true;
    setLiveCloudLoading(true);
    setLiveCloudError(null);
    fetchRoomByShareCode(liveShareCode).then((found) => {
      if (!active) return;
      setLiveCloudLoading(false);
      if (found) {
        setLiveCloudSession(found);
      } else {
        setLiveCloudSession(null);
        setLiveCloudError('Không tìm thấy phòng chia tiền này hoặc phòng đã bị xóa.');
      }
    });

    return () => {
      active = false;
    };
  }, [liveShareCode]);

  const settlement = useMemo(() => calculateSettlement(session), [session]);
  const liveCloudSettlement = useMemo(
    () => (liveCloudSession ? calculateSettlement(liveCloudSession) : null),
    [liveCloudSession],
  );
  const guestSettlement = useMemo(
    () => (hashState.session ? calculateSettlement(hashState.session) : null),
    [hashState.session],
  );

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const navigateTo = useCallback(
    (
      path: string,
      options?: { wizardTitle?: string; replace?: boolean; fromPath?: string },
    ) => {
      const target = normalizePath(path);
      if (options?.fromPath) {
        setPreviousAppPath(options.fromPath);
      }
      if (options?.wizardTitle !== undefined) {
        setWizardInitialTitle(options.wizardTitle);
      } else if (target !== '/tao-phong') {
        setWizardInitialTitle(undefined);
      }

      setPreviewGuestMode(false);
      setPreviewJoinMode(false);
      setHashState({ mode: 'none', session: null, contribution: null, error: null });
      setCurrentPath(target);

      if (typeof window !== 'undefined') {
        if (options?.replace) {
          window.history.replaceState(null, '', target);
        } else {
          window.history.pushState(null, '', target);
        }
        window.scrollTo({ top: 0 });
      }
    },
    [],
  );

  const handleSwitchView = (view: 'organizer' | 'guest') => {
    if (view === 'organizer') {
      navigateTo('/chia-tien', { replace: true });
    } else {
      setPreviewJoinMode(false);
      if (currentPath === '/tao-phong') {
        navigateTo('/chia-tien', { replace: true });
      }
      setPreviewGuestMode(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenCreateWizard = () => {
    navigateTo('/tao-phong', { fromPath: currentPath });
  };

  const handleCompleteCreateWizard = async (
    newSession: SplitSession,
    options: { openInviteModal?: boolean },
  ) => {
    setSession(newSession);
    navigateTo('/chia-tien', { replace: true });
    setMobileTab(newSession.expenses.length > 0 ? 'settle' : 'expenses');

    if (options.openInviteModal) {
      try {
        await navigator.clipboard.writeText(buildRoomInviteUrl(newSession));
      } catch {
        // Ignore clipboard denial
      }
      setShowInviteModal(true);
      notify(`Đã tạo phòng "${newSession.title}".`);
    } else if (newSession.expenses.length > 0) {
      notify(`Đã tạo phòng "${newSession.title}".`);
      triggerCalculate(true);
    } else {
      notify(`Đã tạo phòng "${newSession.title}".`);
    }
  };

  const handleCloseTour = useCallback(() => {
    setShowTour(false);
    try {
      window.localStorage.setItem('chiaqr_spotlight_tour_done_v1', '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (
      currentPath !== '/chia-tien' ||
      hashState.mode !== 'none' ||
      previewGuestMode ||
      previewJoinMode ||
      liveShareCode ||
      session.members.length > 0
    ) {
      return;
    }
    try {
      if (window.localStorage.getItem('chiaqr_spotlight_tour_done_v1') === '1') return;
    } catch {
      // Ignore storage errors
    }
    const timer = window.setTimeout(() => setShowTour(true), 550);
    return () => window.clearTimeout(timer);
  }, [currentPath, hashState.mode, previewGuestMode, previewJoinMode, liveShareCode, session.members.length]);

  const handleFocusTourStep = useCallback((stepId: TourStepId) => {
    if (stepId === 'members') {
      setMobileTab('members');
    } else if (stepId === 'expenses') {
      setMobileTab('expenses');
    } else if (stepId === 'settlement') {
      setMobileTab('settle');
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleAddMember = (name: string) => {
    if (showTour) handleCloseTour();
    const newMember: Member = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
    };
    setSession((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
    }));
  };

  const handleUpdateMember = (id: string, patch: Partial<Member>) => {
    setSession((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const handleRemoveMember = (id: string) => {
    setSession((prev) => {
      const remaining = prev.members.filter((m) => m.id !== id);
      const fallbackPayer = remaining[0]?.id ?? '';
      return {
        ...prev,
        members: remaining,
        expenses: prev.expenses.map((exp) => ({
          ...exp,
          paidById: exp.paidById === id ? fallbackPayer : exp.paidById,
          participantIds: exp.participantIds.filter((pid) => pid !== id),
        })),
      };
    });
  };

  const handleAddExpense = (expense: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {
      ...expense,
      id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setSession((prev) => ({
      ...prev,
      expenses: [...prev.expenses, newExpense],
    }));
    notify(`Đã thêm khoản "${expense.title}".`);
  };

  const handleUpdateExpense = (id: string, expense: Omit<Expense, 'id'>) => {
    setSession((prev) => ({
      ...prev,
      expenses: prev.expenses.map((item) => (item.id === id ? { ...expense, id } : item)),
    }));
    notify(`Đã cập nhật "${expense.title}".`);
  };

  const handleRemoveExpense = (id: string) => {
    setSession((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((item) => item.id !== id),
    }));
  };

  const handleTogglePaid = (transferId: string) => {
    setSession((prev) => {
      const exists = prev.paidTransferIds.includes(transferId);
      return {
        ...prev,
        paidTransferIds: exists
          ? prev.paidTransferIds.filter((id) => id !== transferId)
          : [...prev.paidTransferIds, transferId],
      };
    });
  };

  const handleFocusMemberBank = (memberId: string) => {
    setFocusedMemberId(memberId);
    setMobileTab('members');
    window.setTimeout(() => {
      const el = document.getElementById('member-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  const getEffectiveShareUrl = useCallback(() => {
    const code = roomShareCodes[session.id];
    if (auth.user && code && typeof window !== 'undefined') {
      return `${window.location.origin}/p/${code}`;
    }
    return buildShareUrl(session);
  }, [auth.user, roomShareCodes, session]);

  const handleCopyShareUrl = async () => {
    const url = getEffectiveShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      notify('Đã sao chép link Zalo. Gửi vào nhóm để bạn bè tự quét QR.');
    } catch {
      notify('Không thể sao chép tự động. Hãy kiểm tra quyền trình duyệt.');
    }
  };

  const handleCopyZaloText = async () => {
    const url = getEffectiveShareUrl();
    const text = formatZaloSummaryText(session, settlement, url, isPro);
    try {
      await navigator.clipboard.writeText(text);
      notify('Đã sao chép tin nhắn tổng kết Zalo.');
    } catch {
      notify('Không thể sao chép tự động.');
    }
  };

  const handleCopyUnpaidReminder = async () => {
    const unpaid = settlement.transfers.filter((t) => !t.paid);
    if (unpaid.length === 0) {
      notify('Tất cả mọi người đã chuyển khoản xong!');
      return;
    }
    const memberMap = new Map(session.members.map((m) => [m.id, m]));
    const url = getEffectiveShareUrl();
    const lines = unpaid.map((t) => {
      const fromName = memberMap.get(t.fromId)?.name ?? 'Bạn';
      const toName = memberMap.get(t.toId)?.name ?? 'Bạn';
      return `- ${fromName} -> ${toName}: ${formatVnd(t.amount)}`;
    });
    const text = [
      `Nhắc nhẹ kèo "${session.title}" còn ${unpaid.length} lượt chưa chuyển:`,
      ...lines,
      `Mở link để quét VietQR ngay: ${url}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      notify(`Đã sao chép tin nhắc ${unpaid.length} người chưa chuyển.`);
    } catch {
      notify('Không thể sao chép tự động.');
    }
  };

  const handleSaveCurrentSquad = (name: string) => {
    const newSquad: SavedSquad = {
      id: `squad-${Date.now()}`,
      name,
      updatedAt: new Date().toISOString(),
      members: session.members.map((m) => ({ ...m })),
    };
    const res = saveSquad(newSquad, isPro);
    if (!res.ok) {
      if (res.reason === 'limit_members') {
        notify('Bản miễn phí chỉ lưu đội tối đa 6 người. Nâng cấp Pro để lưu không giới hạn.');
      } else {
        notify('Bản miễn phí chỉ lưu tối đa 1 đội. Nâng cấp Pro để lưu thêm.');
      }
      setShowProModal(true);
      return;
    }
    setSavedSquads(res.squads);
    if (auth.user) {
      upsertCloudSquad(auth.user.id, newSquad);
    }
    notify(`Đã lưu đội "${name}".`);
  };

  const handleLoadSquad = (squad: SavedSquad) => {
    setSession((prev) => ({
      ...prev,
      members: squad.members.map((m) => ({ ...m })),
    }));
    notify(`Đã nạp danh sách đội "${squad.name}".`);
  };

  const handleSaveCurrentSession = () => {
    const res = saveSessionToHistory(session, isPro);
    if (!res.ok) {
      notify('Bản miễn phí chỉ lưu tối đa 2 sự kiện. Nâng cấp Pro để lưu không giới hạn.');
      setShowProModal(true);
      return;
    }
    setSavedSessions(res.sessions);
    if (auth.user) {
      upsertCloudRoom(auth.user.id, session, roomShareCodes[session.id]).then((code) => {
        if (code) {
          setRoomShareCodes((prev) => ({ ...prev, [session.id]: code }));
        }
      });
    }
    notify(`Đã lưu sự kiện "${session.title}".`);
  };

  const handleMergeContribution = (contribution: GuestContribution) => {
    const merged = mergeGuestContribution(session, contribution);
    setSession(merged.session);
    setPreviewJoinMode(false);
    setPendingReply(null);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
      setHashState({ mode: 'none', session: null, contribution: null, error: null });
    }
    notify(
      `Đã gộp thông tin của ${contribution.member.name} (${merged.addedExpenseCount} khoản chi mới).`,
    );
    triggerCalculate(true);
  };

  const isLiveShareView = Boolean(liveShareCode);
  const isJoinView = hashState.mode === 'join' || previewJoinMode;
  const isGuestPayView =
    !isJoinView && (hashState.mode === 'pay' || previewGuestMode || isLiveShareView);
  const showCreateWizard = !isJoinView && !isGuestPayView && currentPath === '/tao-phong';

  const handleEnterApp = (occasionTitle?: string) => {
    navigateTo('/tao-phong', { wizardTitle: occasionTitle, fromPath: currentPath });
  };

  const handleReturnLanding = () => {
    navigateTo('/');
  };

  const isMarketingRoute =
    !isJoinView &&
    !isGuestPayView &&
    currentPath !== '/chia-tien' &&
    currentPath !== '/tao-phong' &&
    currentPath !== '/dang-nhap';

  if (!isJoinView && !isGuestPayView && currentPath === '/dang-nhap') {
    return (
      <MotionConfig reducedMotion="user">
        <LoginPage
          theme={theme}
          isConfigured={auth.isConfigured}
          userEmail={auth.user?.email ?? null}
          userName={auth.profile?.displayName ?? null}
          onToggleTheme={handleToggleTheme}
          onNavigate={navigateTo}
          onBack={() =>
            navigateTo(
              previousAppPath && previousAppPath !== '/dang-nhap' ? previousAppPath : '/',
            )
          }
          onGoogleSignIn={auth.signInWithGoogle}
          onMagicLinkSignIn={auth.signInWithMagicLink}
          onPasswordSignIn={auth.signInWithPassword}
          onPasswordSignUp={auth.signUpWithPassword}
          onSignOut={auth.signOut}
          onNotify={notify}
        />
        <div className="toast-layer">
          <AnimatePresence>
            {toast && (
              <motion.div
                key="toast-banner"
                className="toast-banner"
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.24, ease: EASE_OUT_EXPO },
                }}
                exit={{
                  opacity: 0,
                  y: 8,
                  scale: 0.96,
                  transition: { duration: 0.16, ease: EASE_IN_FAST },
                }}
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>
    );
  }

  if (isMarketingRoute) {
    const matchedUseCase = currentPath.startsWith('/tinh-huong/')
      ? findUseCaseBySlug(currentPath.slice('/tinh-huong/'.length))
      : undefined;

    return (
      <MotionConfig reducedMotion="user">
        {currentPath === '/' ? (
          <LandingPage
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onStartApp={handleEnterApp}
            onNavigate={navigateTo}
            onOpenPro={() => setShowProModal(true)}
          />
        ) : currentPath === '/huong-dan' ? (
          <GuidePage
            currentPath={currentPath}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onNavigate={navigateTo}
          />
        ) : currentPath === '/bang-gia' ? (
          <PricingPage
            currentPath={currentPath}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onNavigate={navigateTo}
            onOpenPro={() => setShowProModal(true)}
          />
        ) : currentPath === '/chinh-sach' ? (
          <LegalPage
            currentPath={currentPath}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onNavigate={navigateTo}
          />
        ) : matchedUseCase ? (
          <UseCasePage
            useCase={matchedUseCase}
            currentPath={currentPath}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onNavigate={navigateTo}
          />
        ) : (
          <NotFoundPage
            currentPath={currentPath}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onNavigate={navigateTo}
          />
        )}
        <ProModal
          open={showProModal}
          isPro={isPro}
          licenseKey={licenseKey}
          userEmail={auth.user?.email ?? null}
          onClose={() => setShowProModal(false)}
          onRequireLogin={() => {
            setShowProModal(false);
            navigateTo('/dang-nhap', { fromPath: currentPath });
          }}
          onActivated={(key) => {
            setLicenseKey(key);
            notify('Đã kích hoạt ChiaQR Pro trọn đời!');
          }}
          onDeactivate={() => {
            clearLicense();
            setLicenseKey(null);
            notify('Đã gỡ mã kích hoạt Pro.');
          }}
          onNotify={notify}
        />
        <AnimatePresence>
          {toast && (
            <motion.div
              key="toast-banner"
              className="toast-banner"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { duration: 0.24, ease: EASE_OUT_EXPO },
              }}
              exit={{
                opacity: 0,
                y: 8,
                scale: 0.96,
                transition: { duration: 0.16, ease: EASE_IN_FAST },
              }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div
      id="top"
      className={!showCreateWizard && !isJoinView && !isGuestPayView ? 'has-mobile-nav' : undefined}
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      <TopBar
        theme={theme}
        isPro={isPro}
        isGuestView={isGuestPayView || isJoinView}
        userEmail={auth.user?.email ?? null}
        userName={auth.profile?.displayName ?? null}
        userAvatarUrl={auth.profile?.avatarUrl ?? null}
        onSwitchView={handleSwitchView}
        onToggleTheme={handleToggleTheme}
        onOpenHistory={() => setShowHistoryModal(true)}
        onOpenPro={() => setShowProModal(true)}
        onOpenAuth={() => navigateTo('/dang-nhap', { fromPath: currentPath })}
        onOpenAccount={() => setShowAccountModal(true)}
        onShareLink={handleCopyShareUrl}
        onResetHome={handleReturnLanding}
      />

      {showCreateWizard ? (
        <div className="guest-standalone" style={{ flex: 1 }}>
          <CreateRoomWizard
            savedSquads={savedSquads}
            initialTitle={wizardInitialTitle}
            defaultHostProfile={auth.profile}
            onCancel={() => navigateTo(previousAppPath || '/')}
            onSkipToWorkspace={() => navigateTo('/chia-tien', { replace: true })}
            onComplete={handleCompleteCreateWizard}
            onNotify={notify}
          />
        </div>
      ) : isJoinView ? (
        <div className="guest-standalone" style={{ flex: 1 }}>
          <RoomJoinWizard
            session={previewJoinMode ? session : hashState.session}
            linkError={previewJoinMode ? null : hashState.error}
            isPreview={previewJoinMode}
            onExitPreview={() => setPreviewJoinMode(false)}
            onApplyDirect={previewJoinMode ? handleMergeContribution : undefined}
            onCreateNew={handleOpenCreateWizard}
            onNotify={notify}
          />
        </div>
      ) : isGuestPayView ? (
        <div className="guest-standalone" style={{ flex: 1 }}>
          {isLiveShareView && liveCloudLoading ? (
            <div className="container" style={{ maxWidth: '640px', paddingBlock: '48px' }}>
              <div className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 700 }}>Đang tải dữ liệu phòng chia tiền...</div>
              </div>
            </div>
          ) : (
            <GuestPayView
              session={
                previewGuestMode
                  ? session
                  : isLiveShareView
                    ? liveCloudSession
                    : hashState.session
              }
              settlement={
                previewGuestMode
                  ? settlement
                  : isLiveShareView
                    ? liveCloudSettlement
                    : guestSettlement
              }
              linkError={
                previewGuestMode
                  ? null
                  : isLiveShareView
                    ? liveCloudError
                    : hashState.error
              }
              isPreview={previewGuestMode}
              onExitPreview={() => setPreviewGuestMode(false)}
              onCreateNew={handleOpenCreateWizard}
              onEditCopy={(shared) => {
                setSession({ ...shared, id: `copy-${Date.now()}` });
                if (window.location.hash) {
                  window.history.replaceState(null, '', window.location.pathname);
                  setHashState({ mode: 'none', session: null, contribution: null, error: null });
                }
                if (isLiveShareView) {
                  navigateTo('/chia-tien');
                }
                setPreviewGuestMode(false);
                notify('Đã mở bản sao để bạn chỉnh sửa.');
              }}
              onNotify={notify}
            />
          )}
        </div>
      ) : (
        <main style={{ flex: 1 }}>
          <section className="workspace-band" aria-label="Không gian chia tiền">
            <div className="container">
              {(() => {
                const step1Done = session.members.length >= 2;
                const step2Done = session.expenses.length > 0;
                const hubMember = settlement.hubMemberId
                  ? session.members.find((m) => m.id === settlement.hubMemberId)
                  : undefined;
                const hubNeedsBank = Boolean(
                  step2Done &&
                    hubMember &&
                    (!hubMember.bankBin || !hubMember.accountNumber?.trim()),
                );
                const step3Done = Boolean(
                  step2Done && settlement.transfers.length > 0 && !hubNeedsBank,
                );
                const roundingLabel =
                  session.roundingStep === 1
                    ? 'Chính xác'
                    : `${session.roundingStep.toLocaleString('vi-VN')}đ`;

                return (
                  <div className="workspace-top-stack">
                    {/* Sleek Room Header */}
                    <div className="workspace-header" aria-label="Thông tin phòng chia tiền">
                      <div className="workspace-header-main">
                        <div className="workspace-title-row">
                          <h1 className="workspace-title">
                            {session.title.trim() || 'Phòng chia tiền mới'}
                          </h1>
                          <button
                            type="button"
                            className="link-btn workspace-edit-btn"
                            style={{ minHeight: '32px', padding: '4px 8px', fontSize: '13px' }}
                            aria-expanded={editingRoomMeta}
                            onClick={() => setEditingRoomMeta((prev) => !prev)}
                          >
                            {editingRoomMeta ? (
                              <>
                                <Check size={14} weight="bold" aria-hidden="true" />
                                Xong
                              </>
                            ) : (
                              <>
                                <SlidersHorizontal size={14} weight="duotone" aria-hidden="true" />
                                <span className="label-full">Sửa tên &amp; làm tròn</span>
                                <span className="label-compact">Sửa</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="workspace-meta-line">
                          <span className="amount-num hide-below-640">
                            {session.date || 'Hôm nay'}
                          </span>
                          <span className="hide-below-640" aria-hidden="true">
                            ·
                          </span>
                          <span>
                            Tổng chi{' '}
                            <AnimatedVnd
                              amount={settlement.totalSpend}
                              animateFromZeroKey={calcRunId}
                              durationMs={520}
                              style={{ fontWeight: 800, color: 'var(--text-primary)' }}
                            />
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Mỗi người{' '}
                            <AnimatedVnd
                              amount={settlement.averagePerPerson}
                              animateFromZeroKey={calcRunId}
                              delayMs={60}
                              durationMs={520}
                              style={{ fontWeight: 800, color: 'var(--text-primary)' }}
                            />
                          </span>
                          <span className="hide-below-640" aria-hidden="true">
                            ·
                          </span>
                          <span className="hide-below-640">Làm tròn {roundingLabel}</span>
                        </div>
                      </div>

                      <div className="workspace-room-buttons">
                        <button
                          type="button"
                          data-tour="invite-btn"
                          className="btn btn-outline btn-sm workspace-action-pill"
                          onClick={() => setShowInviteModal(true)}
                        >
                          <UserPlus size={15} weight="duotone" aria-hidden="true" />
                          <span className="label-full">Mời bạn nhập khoản</span>
                          <span className="label-compact">Mời bạn</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm workspace-action-pill"
                          onClick={handleOpenCreateWizard}
                        >
                          <PlusCircle size={15} weight="duotone" aria-hidden="true" />
                          <span className="label-full">Tạo phòng mới</span>
                          <span className="label-compact">Phòng mới</span>
                        </button>
                        <button
                          type="button"
                          className="link-btn workspace-tour-btn"
                          aria-label="Hướng dẫn"
                          onClick={() => setShowTour(true)}
                        >
                          <Compass size={16} weight="duotone" aria-hidden="true" />
                          <span className="workspace-tour-label">Hướng dẫn</span>
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Room Settings Drawer */}
                    <AnimatePresence initial={false}>
                      {editingRoomMeta && (
                        <motion.div
                          key="room-meta-drawer"
                          variants={DRAWER_VARIANTS}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          className="workspace-meta-drawer"
                        >
                          <div className="workspace-room-inputs">
                            <div className="field-group">
                              <label htmlFor="session-title-input" className="field-label">
                                Tên buổi / Chuyến đi
                              </label>
                              <input
                                id="session-title-input"
                                type="text"
                                className="text-input"
                                placeholder="Đặt tên (vd: Ăn tối thứ 6)..."
                                value={session.title}
                                onChange={(e) =>
                                  setSession((prev) => ({ ...prev, title: e.target.value }))
                                }
                              />
                            </div>

                            <div className="field-group">
                              <label htmlFor="session-date-input" className="field-label">
                                Ngày
                              </label>
                              <input
                                id="session-date-input"
                                type="date"
                                className="text-input amount-num"
                                value={session.date}
                                onChange={(e) =>
                                  setSession((prev) => ({ ...prev, date: e.target.value }))
                                }
                              />
                            </div>

                            <div className="field-group">
                              <span className="field-label">Làm tròn</span>
                              <div className="segmented" role="group" aria-label="Bước làm tròn">
                                {([1, 1000, 5000] as RoundingStep[]).map((step) => (
                                  <button
                                    key={step}
                                    type="button"
                                    className={`segmented-btn ${session.roundingStep === step ? 'is-active' : ''}`}
                                    onClick={() =>
                                      setSession((prev) => ({ ...prev, roundingStep: step }))
                                    }
                                  >
                                    {session.roundingStep === step && (
                                      <motion.span
                                        layoutId="rounding-pill"
                                        className="sliding-pill segmented-pill"
                                        transition={SPRING_CRISP}
                                        aria-hidden="true"
                                      />
                                    )}
                                    {step === 1 ? 'Chính xác' : `${step.toLocaleString('vi-VN')}đ`}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Guest Local-Storage Warning */}
                    {!auth.user && !guestBannerDismissed && (
                      <div className="guest-storage-banner" role="note">
                        <div className="guest-storage-banner-text">
                          <WarningCircle size={18} weight="fill" aria-hidden="true" />
                          <span className="label-full">
                            <strong>Đang dùng chế độ khách ·</strong> Dữ liệu chỉ lưu tạm trên
                            thiết bị này và có thể bị xóa bất ngờ khi dọn trình duyệt hoặc đổi máy.
                          </span>
                          <span className="label-compact">
                            Lưu tạm trên máy · dễ mất dữ liệu
                          </span>
                        </div>
                        <div className="guest-storage-banner-actions">
                          <button
                            type="button"
                            className="btn btn-sm guest-banner-cta"
                            onClick={() => navigateTo('/dang-nhap', { fromPath: currentPath })}
                          >
                            <span className="label-full">Đăng nhập để sao lưu</span>
                            <span className="label-compact">Đăng nhập</span>
                          </button>
                          <button
                            type="button"
                            className="link-btn"
                            style={{ minHeight: '30px', padding: '4px' }}
                            aria-label="Ẩn thông báo lưu cục bộ"
                            onClick={() => setGuestBannerDismissed(true)}
                          >
                            <X size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Compact Auto-Retiring Next-Step Strip */}
                    <AnimatePresence initial={false}>
                      {!step3Done && (
                        <motion.div
                          key="workspace-next-bar"
                          variants={DRAWER_VARIANTS}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          className="workspace-next-bar"
                          aria-label="Bước tiếp theo"
                        >
                          {!step1Done ? (
                            <>
                              <div className="workspace-next-text">
                                <span className="step-pill">Bước 1/3</span>
                                <span>Thêm ít nhất 2 thành viên để bắt đầu.</span>
                              </div>
                              <div className="workspace-guide-actions">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={handleOpenCreateWizard}
                                >
                                  Hướng dẫn tạo phòng 4 bước
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => {
                                    setMobileTab('members');
                                    window.setTimeout(() => {
                                      document.getElementById('new-member-name')?.focus();
                                    }, 40);
                                  }}
                                >
                                  Nhập nhanh bên dưới
                                </button>
                              </div>
                            </>
                          ) : !step2Done ? (
                            <>
                              <div className="workspace-next-text">
                                <span className="step-pill">Bước 2/3</span>
                                <span>Nhập khoản chi đầu tiên để ChiaQR tự tính.</span>
                              </div>
                              <div className="workspace-guide-actions">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => {
                                    setMobileTab('expenses');
                                    setOpenComposerSignal((n) => n + 1);
                                  }}
                                >
                                  + Thêm khoản chi đầu tiên
                                </button>
                              </div>
                            </>
                          ) : (
                            hubNeedsBank &&
                            hubMember && (
                              <>
                                <div className="workspace-next-text">
                                  <span className="step-pill">Bước 3/3</span>
                                  <span>
                                    Gắn ngân hàng cho {hubMember.name} để tạo mã VietQR.
                                  </span>
                                </div>
                                <div className="workspace-guide-actions">
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleFocusMemberBank(hubMember.id)}
                                  >
                                    Chọn ngân hàng cho {hubMember.name}
                                  </button>
                                </div>
                              </>
                            )
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })()}
            </div>

            <div
              className={`container workspace-members-wrap ${
                mobileTab !== 'members' ? 'mobile-panel-hidden' : ''
              }`}
            >
              <MemberManager
                members={session.members}
                savedSquads={savedSquads}
                isPro={isPro}
                focusedMemberId={focusedMemberId}
                onAddMember={handleAddMember}
                onUpdateMember={handleUpdateMember}
                onRemoveMember={handleRemoveMember}
                onSaveCurrentSquad={handleSaveCurrentSquad}
                onLoadSquad={handleLoadSquad}
                onOpenPro={() => setShowProModal(true)}
              />
              <div className="mobile-only-cta">
                <button
                  type="button"
                  className="btn btn-solid"
                  style={{ width: '100%' }}
                  onClick={() => setMobileTab('expenses')}
                >
                  Tiếp theo: Khoản chi ({session.expenses.length})
                </button>
              </div>
            </div>

            <div className="container workspace-grid">
              <div className={mobileTab !== 'expenses' ? 'mobile-panel-hidden' : undefined}>
                <ExpenseList
                  members={session.members}
                  expenses={session.expenses}
                  isPro={isPro}
                  openComposerSignal={openComposerSignal}
                  onAddExpense={handleAddExpense}
                  onUpdateExpense={handleUpdateExpense}
                  onRemoveExpense={handleRemoveExpense}
                  onOpenPro={() => setShowProModal(true)}
                />
                <div className="mobile-only-cta">
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    onClick={() => triggerCalculate(true)}
                  >
                    Tính chia tiền &amp; Xem QR
                  </button>
                </div>
              </div>

              <div className={mobileTab !== 'settle' ? 'mobile-panel-hidden' : undefined}>
                <SettlementBoard
                  session={session}
                  settlement={settlement}
                  calcRunId={calcRunId}
                  isCalculating={isCalculating}
                  calcStepIndex={calcStepIndex}
                  onTriggerCalculate={() => triggerCalculate(false)}
                  onTogglePaid={handleTogglePaid}
                  onChangeHub={(memberId) =>
                    setSession((prev) => ({ ...prev, hubMemberId: memberId }))
                  }
                  onFocusMemberBank={handleFocusMemberBank}
                  onCopyZaloText={handleCopyZaloText}
                  onCopyUnpaidReminder={handleCopyUnpaidReminder}
                  onSharePaymentLink={handleCopyShareUrl}
                  onOpenZaloCard={() => setShowZaloCardModal(true)}
                  onNotify={notify}
                />
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong style={{ color: 'var(--accent-primary)' }}>ChiaQR</strong>: Chia tiền nhóm
            &amp; tạo mã VietQR chuẩn EMVCo NAPAS 247 ngay trên trình duyệt.
          </div>
          <div>Dữ liệu lưu cục bộ trên máy bạn hoặc nén trực tiếp trong liên kết chia sẻ.</div>
        </div>
      </footer>

      {/* Pending Guest Contribution Confirmation Modal (#r=...) */}
      <AnimatedModal
        open={Boolean(pendingReply)}
        onClose={() => {
          setPendingReply(null);
          window.history.replaceState(null, '', window.location.pathname);
          setHashState({ mode: 'none', session: null, contribution: null, error: null });
        }}
        ariaLabelledBy="reply-merge-title"
      >
        {pendingReply && (
          <>
            <h2 id="reply-merge-title" className="section-heading">
              Cập nhật mới từ {pendingReply.member.name}
            </h2>
            <p className="section-subheading" style={{ marginBottom: '14px' }}>
              Bạn của bạn vừa gửi thông tin tham gia phòng &quot;{pendingReply.roomTitle}&quot;.
            </p>
            <div className="inset-drawer" style={{ marginTop: 0, marginBottom: '16px' }}>
              <div>
                <strong>Thành viên:</strong> {pendingReply.member.name}{' '}
                {pendingReply.isNewMember ? '(mới)' : ''}
              </div>
              <div>
                <strong>Khoản chi mới:</strong> {pendingReply.addedExpenses.length} khoản (
                <span className="amount-num">
                  {formatVnd(
                    pendingReply.addedExpenses.reduce((s, e) => s + e.amount, 0),
                  )}
                </span>
                )
              </div>
              <div>
                <strong>Ngân hàng:</strong>{' '}
                {pendingReply.member.accountNumber
                  ? `${pendingReply.member.bankBin} · ${pendingReply.member.accountNumber}`
                  : 'Không thay đổi'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setPendingReply(null);
                  window.history.replaceState(null, '', window.location.pathname);
                  setHashState({ mode: 'none', session: null, contribution: null, error: null });
                }}
              >
                Bỏ qua
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleMergeContribution(pendingReply)}
              >
                Chấp nhận &amp; gộp vào phòng
              </button>
            </div>
          </>
        )}
      </AnimatedModal>

      <InviteRoomModal
        open={showInviteModal}
        session={session}
        onClose={() => setShowInviteModal(false)}
        onOpenJoinPreview={() => setPreviewJoinMode(true)}
        onMergeContribution={handleMergeContribution}
        onNotify={notify}
      />

      <ZaloSummaryCard
        open={showZaloCardModal}
        session={session}
        settlement={settlement}
        isPro={isPro}
        onClose={() => setShowZaloCardModal(false)}
        onOpenPro={() => {
          setShowZaloCardModal(false);
          setShowProModal(true);
        }}
        onNotify={notify}
      />

      <HistorySquadsModal
        open={showHistoryModal}
        isPro={isPro}
        userEmail={auth.user?.email ?? null}
        squads={savedSquads}
        sessions={savedSessions}
        onClose={() => setShowHistoryModal(false)}
        onOpenAuth={() => navigateTo('/dang-nhap', { fromPath: currentPath })}
        onLoadSquad={handleLoadSquad}
        onDeleteSquad={(id) => {
          setSavedSquads(deleteSavedSquad(id));
          if (auth.user) {
            deleteCloudSquad(auth.user.id, id);
          }
          notify('Đã xóa đội.');
        }}
        onSaveCurrentSession={handleSaveCurrentSession}
        onLoadSession={(loaded) => {
          setSession(loaded);
          notify(`Đã mở sự kiện "${loaded.title}".`);
        }}
        onDeleteSession={(id) => {
          setSavedSessions(deleteSavedSession(id));
          if (auth.user) {
            deleteCloudRoom(auth.user.id, id);
          }
          notify('Đã xóa sự kiện.');
        }}
        onDataImported={() => {
          setSavedSquads(loadSavedSquads());
          setSavedSessions(loadSavedSessions());
        }}
        onOpenPro={() => {
          setShowHistoryModal(false);
          setShowProModal(true);
        }}
        onNotify={notify}
      />

      <ProModal
        open={showProModal}
        isPro={isPro}
        licenseKey={licenseKey}
        userEmail={auth.user?.email ?? null}
        onClose={() => setShowProModal(false)}
        onRequireLogin={() => {
          setShowProModal(false);
          navigateTo('/dang-nhap', { fromPath: currentPath });
        }}
        onActivated={(key) => {
          setLicenseKey(key);
          if (auth.user) {
            auth.saveProfile({ isPro: true });
          }
        }}
        onDeactivate={() => {
          clearLicense();
          setLicenseKey(null);
          notify('Đã gỡ mã kích hoạt Pro.');
        }}
        onNotify={notify}
      />

      <AccountModal
        open={showAccountModal}
        email={auth.user?.email ?? ''}
        profile={auth.profile}
        onClose={() => setShowAccountModal(false)}
        onSaveProfile={auth.saveProfile}
        onSignOut={auth.signOut}
        onNotify={notify}
      />

      <SpotlightOnboarding
        open={
          showTour &&
          !showCreateWizard &&
          !isJoinView &&
          !isGuestPayView &&
          !showProModal &&
          !showHistoryModal &&
          !showAccountModal &&
          !showInviteModal &&
          !showZaloCardModal
        }
        isSignedIn={Boolean(auth.user)}
        onClose={handleCloseTour}
        onFocusStep={handleFocusTourStep}
        onOpenAuth={() => {
          handleCloseTour();
          navigateTo('/dang-nhap', { fromPath: currentPath });
        }}
      />

      <div className="toast-layer">
        <AnimatePresence>
          {toast && (
            <motion.div
              key="toast-banner"
              className="toast-banner"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { duration: 0.24, ease: EASE_OUT_EXPO },
              }}
              exit={{
                opacity: 0,
                y: 8,
                scale: 0.96,
                transition: { duration: 0.16, ease: EASE_IN_FAST },
              }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!showCreateWizard && !isJoinView && !isGuestPayView && (
        <nav className="mobile-bottom-nav" aria-label="Điều hướng nhanh">
          <button
            type="button"
            className={`mobile-tab-btn ${mobileTab === 'members' ? 'is-active' : ''}`}
            onClick={() => {
              setMobileTab('members');
              document.getElementById('member-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            {mobileTab === 'members' && (
              <motion.span
                layoutId="mobile-tab-pill"
                className="sliding-pill mobile-tab-pill"
                transition={SPRING_CRISP}
                aria-hidden="true"
              />
            )}
            Thành viên ({session.members.length})
          </button>
          <button
            type="button"
            className={`mobile-tab-btn ${mobileTab === 'expenses' ? 'is-active' : ''}`}
            onClick={() => {
              setMobileTab('expenses');
              document.getElementById('expenses-heading')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            {mobileTab === 'expenses' && (
              <motion.span
                layoutId="mobile-tab-pill"
                className="sliding-pill mobile-tab-pill"
                transition={SPRING_CRISP}
                aria-hidden="true"
              />
            )}
            Khoản chi ({session.expenses.length})
          </button>
          <button
            type="button"
            className={`mobile-tab-btn ${mobileTab === 'settle' ? 'is-primary-active' : ''}`}
            onClick={() => {
              setMobileTab('settle');
              document
                .getElementById('settlement-section')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            {mobileTab === 'settle' && (
              <motion.span
                layoutId="mobile-tab-pill"
                className="sliding-pill mobile-tab-pill is-primary"
                transition={SPRING_CRISP}
                aria-hidden="true"
              />
            )}
            Chia tiền ({settlement.transfers.length})
          </button>
        </nav>
      )}
    </div>
    </MotionConfig>
  );
}

export default App;
