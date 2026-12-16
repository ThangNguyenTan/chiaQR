import type { SavedSquad, SplitSession } from '../types/split';

const ACTIVE_SESSION_KEY = 'chiaqr_active_session_v1';
const SAVED_SQUADS_KEY = 'chiaqr_saved_squads_v1';
const SAVED_SESSIONS_KEY = 'chiaqr_saved_sessions_v1';

export const FREE_LIMITS = {
  maxSquads: 1,
  maxMembersPerSquad: 6,
  maxSavedSessions: 2,
};

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveSession(): SplitSession | null {
  const parsed = safeReadJson<SplitSession | null>(ACTIVE_SESSION_KEY, null);
  if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.expenses)) {
    return null;
  }
  return parsed;
}

export function saveActiveSession(session: SplitSession): void {
  safeWriteJson(ACTIVE_SESSION_KEY, session);
}

export function loadSavedSquads(): SavedSquad[] {
  const list = safeReadJson<SavedSquad[]>(SAVED_SQUADS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveSquad(
  squad: SavedSquad,
  isPro: boolean,
): { ok: boolean; squads: SavedSquad[]; reason?: 'limit_squads' | 'limit_members' } {
  const current = loadSavedSquads();
  const existsIdx = current.findIndex((item) => item.id === squad.id);

  if (!isPro) {
    if (squad.members.length > FREE_LIMITS.maxMembersPerSquad) {
      return { ok: false, squads: current, reason: 'limit_members' };
    }
    if (existsIdx === -1 && current.length >= FREE_LIMITS.maxSquads) {
      return { ok: false, squads: current, reason: 'limit_squads' };
    }
  }

  const next =
    existsIdx >= 0
      ? current.map((item, idx) => (idx === existsIdx ? squad : item))
      : [squad, ...current];

  safeWriteJson(SAVED_SQUADS_KEY, next);
  return { ok: true, squads: next };
}

export function deleteSavedSquad(id: string): SavedSquad[] {
  const next = loadSavedSquads().filter((item) => item.id !== id);
  safeWriteJson(SAVED_SQUADS_KEY, next);
  return next;
}

export function loadSavedSessions(): SplitSession[] {
  const list = safeReadJson<SplitSession[]>(SAVED_SESSIONS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveSessionToHistory(
  session: SplitSession,
  isPro: boolean,
): { ok: boolean; sessions: SplitSession[]; reason?: 'limit_sessions' } {
  const current = loadSavedSessions();
  const existsIdx = current.findIndex((item) => item.id === session.id);

  if (!isPro && existsIdx === -1 && current.length >= FREE_LIMITS.maxSavedSessions) {
    return { ok: false, sessions: current, reason: 'limit_sessions' };
  }

  const copy: SplitSession = {
    ...session,
    members: session.members.map((m) => ({ ...m })),
    expenses: session.expenses.map((e) => ({ ...e })),
    paidTransferIds: [...session.paidTransferIds],
  };

  const next =
    existsIdx >= 0
      ? current.map((item, idx) => (idx === existsIdx ? copy : item))
      : [copy, ...current];

  safeWriteJson(SAVED_SESSIONS_KEY, next);
  return { ok: true, sessions: next };
}

export function deleteSavedSession(id: string): SplitSession[] {
  const next = loadSavedSessions().filter((item) => item.id !== id);
  safeWriteJson(SAVED_SESSIONS_KEY, next);
  return next;
}

export function exportBackupJson(): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      squads: loadSavedSquads(),
      sessions: loadSavedSessions(),
    },
    null,
    2,
  );
}

export function importBackupJson(jsonText: string): {
  ok: boolean;
  squadsCount: number;
  sessionsCount: number;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonText) as {
      version?: number;
      squads?: unknown;
      sessions?: unknown;
    };
    if (
      !parsed ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.squads) ||
      !Array.isArray(parsed.sessions)
    ) {
      return {
        ok: false,
        squadsCount: 0,
        sessionsCount: 0,
        error: 'Tệp sao lưu không đúng định dạng ChiaQR.',
      };
    }

    const squads = parsed.squads as SavedSquad[];
    const sessions = parsed.sessions as SplitSession[];
    safeWriteJson(SAVED_SQUADS_KEY, squads);
    safeWriteJson(SAVED_SESSIONS_KEY, sessions);
    return {
      ok: true,
      squadsCount: squads.length,
      sessionsCount: sessions.length,
    };
  } catch {
    return {
      ok: false,
      squadsCount: 0,
      sessionsCount: 0,
      error: 'Không thể đọc nội dung JSON.',
    };
  }
}
