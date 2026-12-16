import LZString from 'lz-string';
import type {
  Expense,
  GuestContribution,
  Member,
  RoundingStep,
  SplitSession,
} from '../types/split';

interface CompactMember {
  i: string;
  n: string;
  b?: string;
  a?: string;
  an?: string;
}

interface CompactExpense {
  i: string;
  t: string;
  a: number;
  p: string;
  m: Expense['splitMode'];
  ps: string[];
  w?: Record<string, number>;
  ex?: Record<string, number>;
  tg?: Expense['tag'];
  vp?: number;
  sp?: number;
  tp?: number;
}

interface CompactSession {
  v: 1;
  i: string;
  t: string;
  d: string;
  r: RoundingStep;
  h?: string;
  m: CompactMember[];
  e: CompactExpense[];
  pt: string[];
}

function toCompact(session: SplitSession): CompactSession {
  return {
    v: 1,
    i: session.id,
    t: session.title,
    d: session.date,
    r: session.roundingStep,
    ...(session.hubMemberId ? { h: session.hubMemberId } : {}),
    m: session.members.map((member) => ({
      i: member.id,
      n: member.name,
      ...(member.bankBin ? { b: member.bankBin } : {}),
      ...(member.accountNumber ? { a: member.accountNumber } : {}),
      ...(member.accountName ? { an: member.accountName } : {}),
    })),
    e: session.expenses.map((expense) => ({
      i: expense.id,
      t: expense.title,
      a: expense.amount,
      p: expense.paidById,
      m: expense.splitMode,
      ps: expense.participantIds,
      ...(expense.weights ? { w: expense.weights } : {}),
      ...(expense.exactShares ? { ex: expense.exactShares } : {}),
      ...(expense.tag ? { tg: expense.tag } : {}),
      ...(expense.vatPercent ? { vp: expense.vatPercent } : {}),
      ...(expense.servicePercent ? { sp: expense.servicePercent } : {}),
      ...(expense.tipAmount ? { tp: expense.tipAmount } : {}),
    })),
    pt: session.paidTransferIds,
  };
}

function fromCompact(raw: unknown): SplitSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<CompactSession>;
  if (obj.v !== 1 || typeof obj.t !== 'string' || !Array.isArray(obj.m) || !Array.isArray(obj.e)) {
    return null;
  }

  const rounding: RoundingStep =
    obj.r === 1000 || obj.r === 5000 ? obj.r : 1;

  const members: Member[] = obj.m
    .filter((m): m is CompactMember => Boolean(m && typeof m.i === 'string' && typeof m.n === 'string'))
    .map((m) => ({
      id: m.i,
      name: m.n,
      ...(m.b ? { bankBin: m.b } : {}),
      ...(m.a ? { accountNumber: m.a } : {}),
      ...(m.an ? { accountName: m.an } : {}),
    }));

  const expenses: Expense[] = obj.e
    .filter((e): e is CompactExpense => Boolean(e && typeof e.i === 'string' && typeof e.t === 'string' && typeof e.a === 'number'))
    .map((e) => ({
      id: e.i,
      title: e.t,
      amount: e.a,
      paidById: e.p,
      splitMode: e.m === 'weight' || e.m === 'exact' ? e.m : 'equal',
      participantIds: Array.isArray(e.ps) ? e.ps : [],
      ...(e.w ? { weights: e.w } : {}),
      ...(e.ex ? { exactShares: e.ex } : {}),
      ...(e.tg ? { tag: e.tg } : {}),
      ...(typeof e.vp === 'number' ? { vatPercent: e.vp } : {}),
      ...(typeof e.sp === 'number' ? { servicePercent: e.sp } : {}),
      ...(typeof e.tp === 'number' ? { tipAmount: e.tp } : {}),
    }));

  return {
    id: typeof obj.i === 'string' ? obj.i : `shared-${Date.now()}`,
    title: obj.t,
    date: typeof obj.d === 'string' ? obj.d : '',
    roundingStep: rounding,
    ...(typeof obj.h === 'string' ? { hubMemberId: obj.h } : {}),
    members,
    expenses,
    paidTransferIds: Array.isArray(obj.pt) ? obj.pt : [],
  };
}

export function encodeSessionToHash(session: SplitSession): string {
  const json = JSON.stringify(toCompact(session));
  const compressed = LZString.compressToEncodedURIComponent(json);
  return `#s=${compressed}`;
}

export function buildShareUrl(session: SplitSession, baseUrl?: string): string {
  const hash = encodeSessionToHash(session);
  const origin =
    baseUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : 'https://chiaqr.vn/');
  return `${origin}${hash}`;
}

export function decodeSessionFromHash(hash: string): {
  session: SplitSession | null;
  error: string | null;
} {
  if (!hash || !hash.includes('s=')) {
    return { session: null, error: null };
  }

  try {
    const idx = hash.indexOf('s=');
    const encoded = hash.slice(idx + 2).split('&')[0];
    if (!encoded) {
      return { session: null, error: 'Liên kết chia sẻ bị thiếu dữ liệu.' };
    }
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) {
      return { session: null, error: 'Không thể giải mã liên kết chia sẻ. Liên kết có thể bị cắt bớt.' };
    }
    const parsed: unknown = JSON.parse(json);
    const session = fromCompact(parsed);
    if (!session) {
      return { session: null, error: 'Dữ liệu trong liên kết chia sẻ không hợp lệ.' };
    }
    return { session, error: null };
  } catch {
    return { session: null, error: 'Liên kết chia sẻ bị hỏng hoặc không đúng định dạng.' };
  }
}

export function encodeRoomInviteHash(session: SplitSession): string {
  const json = JSON.stringify(toCompact(session));
  const compressed = LZString.compressToEncodedURIComponent(json);
  return `#join=${compressed}`;
}

export function buildRoomInviteUrl(session: SplitSession, baseUrl?: string): string {
  const hash = encodeRoomInviteHash(session);
  const origin =
    baseUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : 'https://chiaqr.vn/');
  return `${origin}${hash}`;
}

export function decodeRoomInviteHash(hash: string): {
  session: SplitSession | null;
  error: string | null;
} {
  if (!hash || !hash.includes('join=')) {
    return { session: null, error: null };
  }
  try {
    const idx = hash.indexOf('join=');
    const encoded = hash.slice(idx + 5).split('&')[0];
    if (!encoded) {
      return { session: null, error: 'Liên kết mời vào phòng bị thiếu dữ liệu.' };
    }
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) {
      return { session: null, error: 'Không thể giải mã liên kết mời vào phòng.' };
    }
    const parsed: unknown = JSON.parse(json);
    const session = fromCompact(parsed);
    if (!session) {
      return { session: null, error: 'Dữ liệu phòng không hợp lệ.' };
    }
    return { session, error: null };
  } catch {
    return { session: null, error: 'Liên kết mời vào phòng bị hỏng.' };
  }
}

export function encodeContributionHash(contribution: GuestContribution): string {
  const json = JSON.stringify(contribution);
  const compressed = LZString.compressToEncodedURIComponent(json);
  return `#r=${compressed}`;
}

export function buildContributionUrl(
  contribution: GuestContribution,
  baseUrl?: string,
): string {
  const hash = encodeContributionHash(contribution);
  const origin =
    baseUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : 'https://chiaqr.vn/');
  return `${origin}${hash}`;
}

export function decodeContributionHash(hash: string): {
  contribution: GuestContribution | null;
  error: string | null;
} {
  if (!hash || !hash.includes('r=')) {
    return { contribution: null, error: null };
  }
  try {
    const idx = hash.indexOf('r=');
    const encoded = hash.slice(idx + 2).split('&')[0];
    if (!encoded) {
      return { contribution: null, error: 'Liên kết cập nhật bị thiếu dữ liệu.' };
    }
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) {
      return { contribution: null, error: 'Không thể giải mã cập nhật từ bạn bè.' };
    }
    const parsed = JSON.parse(json) as Partial<GuestContribution>;
    if (
      !parsed ||
      typeof parsed.sessionId !== 'string' ||
      !parsed.member ||
      typeof parsed.member.name !== 'string' ||
      !Array.isArray(parsed.addedExpenses)
    ) {
      return { contribution: null, error: 'Dữ liệu cập nhật không hợp lệ.' };
    }
    return { contribution: parsed as GuestContribution, error: null };
  } catch {
    return { contribution: null, error: 'Liên kết cập nhật bị hỏng.' };
  }
}

export function mergeGuestContribution(
  session: SplitSession,
  contribution: GuestContribution,
): {
  session: SplitSession;
  addedExpenseCount: number;
  updatedBank: boolean;
  addedNewMember: boolean;
} {
  const normalizedName = contribution.member.name.trim().toLowerCase();
  const existingIdx = session.members.findIndex(
    (m) =>
      m.id === contribution.member.id ||
      m.name.trim().toLowerCase() === normalizedName,
  );

  let resolvedMemberId = contribution.member.id;
  let updatedBank = false;
  let addedNewMember = false;
  let nextMembers: Member[];

  if (existingIdx >= 0) {
    const existing = session.members[existingIdx];
    resolvedMemberId = existing.id;
    const hasIncomingBank = Boolean(
      contribution.member.bankBin && contribution.member.accountNumber?.trim(),
    );
    if (hasIncomingBank) {
      updatedBank = true;
    }
    nextMembers = session.members.map((m, idx) =>
      idx === existingIdx
        ? {
            ...m,
            ...(contribution.member.bankBin ? { bankBin: contribution.member.bankBin } : {}),
            ...(contribution.member.accountNumber
              ? { accountNumber: contribution.member.accountNumber }
              : {}),
            ...(contribution.member.accountName
              ? { accountName: contribution.member.accountName }
              : {}),
          }
        : m,
    );
  } else {
    addedNewMember = true;
    resolvedMemberId =
      contribution.member.id ||
      `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    nextMembers = [
      ...session.members,
      {
        ...contribution.member,
        id: resolvedMemberId,
      },
    ];
    updatedBank = Boolean(
      contribution.member.bankBin && contribution.member.accountNumber?.trim(),
    );
  }

  const existingExpenseIds = new Set(session.expenses.map((e) => e.id));
  const validMemberIds = new Set(nextMembers.map((m) => m.id));
  const newExpenses: Expense[] = [];

  for (const exp of contribution.addedExpenses) {
    if (existingExpenseIds.has(exp.id)) continue;
    const participantSet = new Set(
      exp.participantIds.map((pid) =>
        pid === contribution.member.id ? resolvedMemberId : pid,
      ),
    );
    if (addedNewMember && exp.splitMode === 'equal' && participantSet.size === 0) {
      for (const m of nextMembers) participantSet.add(m.id);
    }
    const filteredParticipants = Array.from(participantSet).filter((id) =>
      validMemberIds.has(id),
    );
    newExpenses.push({
      ...exp,
      paidById: exp.paidById === contribution.member.id ? resolvedMemberId : exp.paidById,
      participantIds:
        filteredParticipants.length > 0
          ? filteredParticipants
          : nextMembers.map((m) => m.id),
    });
  }

  return {
    session: {
      ...session,
      members: nextMembers,
      expenses: [...session.expenses, ...newExpenses],
    },
    addedExpenseCount: newExpenses.length,
    updatedBank,
    addedNewMember,
  };
}
