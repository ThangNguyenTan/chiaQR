import type { Expense, Member, RoundingStep, SavedSquad, SplitSession } from '../types/split';
import { supabase } from './supabase';

export interface UserProfile {
  id: string;
  displayName: string;
  avatarUrl?: string;
  bankBin?: string;
  accountNumber?: string;
  accountName?: string;
  preferredPayApp?: string;
  isPro: boolean;
}

const SHARE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function generateShareCode(length = 8): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += SHARE_ALPHABET[bytes[i] % SHARE_ALPHABET.length];
  }
  return code;
}

export function mergeLocalAndCloudSessions(
  local: SplitSession[],
  cloud: SplitSession[],
): SplitSession[] {
  const map = new Map<string, SplitSession>();
  for (const item of local) {
    map.set(item.id, item);
  }
  // Cloud version wins for matching IDs (authoritative synced state)
  for (const item of cloud) {
    map.set(item.id, item);
  }
  return Array.from(map.values());
}

export function mergeLocalAndCloudSquads(
  local: SavedSquad[],
  cloud: SavedSquad[],
): SavedSquad[] {
  const map = new Map<string, SavedSquad>();
  for (const item of local) {
    map.set(item.id, item);
  }
  for (const item of cloud) {
    const existing = map.get(item.id);
    if (!existing || item.updatedAt >= existing.updatedAt) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
}

interface ProfileRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bank_bin: string | null;
  account_number: string | null;
  account_name: string | null;
  preferred_pay_app: string | null;
  is_pro: boolean | null;
}

function rowToProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    displayName: row.display_name ?? '',
    ...(row.avatar_url ? { avatarUrl: row.avatar_url } : {}),
    ...(row.bank_bin ? { bankBin: row.bank_bin } : {}),
    ...(row.account_number ? { accountNumber: row.account_number } : {}),
    ...(row.account_name ? { accountName: row.account_name } : {}),
    ...(row.preferred_pay_app ? { preferredPayApp: row.preferred_pay_app } : {}),
    isPro: Boolean(row.is_pro),
  };
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, display_name, avatar_url, bank_bin, account_number, account_name, preferred_pay_app, is_pro',
    )
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return rowToProfile(data as ProfileRow);
}

export async function upsertUserProfile(
  userId: string,
  patch: Partial<Omit<UserProfile, 'id'>>,
): Promise<UserProfile | null> {
  if (!supabase) return null;
  const payload: Record<string, unknown> = { id: userId };
  if (patch.displayName !== undefined) payload.display_name = patch.displayName;
  if (patch.avatarUrl !== undefined) payload.avatar_url = patch.avatarUrl ?? null;
  if (patch.bankBin !== undefined) payload.bank_bin = patch.bankBin || null;
  if (patch.accountNumber !== undefined) payload.account_number = patch.accountNumber || null;
  if (patch.accountName !== undefined) payload.account_name = patch.accountName || null;
  if (patch.preferredPayApp !== undefined) {
    payload.preferred_pay_app = patch.preferredPayApp || null;
  }
  if (patch.isPro !== undefined) payload.is_pro = patch.isPro;

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload)
    .select(
      'id, display_name, avatar_url, bank_bin, account_number, account_name, preferred_pay_app, is_pro',
    )
    .maybeSingle();

  if (error || !data) return null;
  return rowToProfile(data as ProfileRow);
}

interface SquadRow {
  id: string;
  name: string;
  members: Member[];
  updated_at: string;
}

export async function fetchCloudSquads(userId: string): Promise<SavedSquad[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('squads')
    .select('id, name, members, updated_at')
    .eq('owner_id', userId)
    .order('updated_at', { ascending: false });

  if (error || !Array.isArray(data)) return [];
  return (data as SquadRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    updatedAt: row.updated_at,
    members: Array.isArray(row.members) ? row.members : [],
  }));
}

export async function upsertCloudSquad(userId: string, squad: SavedSquad): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('squads').upsert({
    id: squad.id,
    owner_id: userId,
    name: squad.name,
    members: squad.members,
  });
  return !error;
}

export async function deleteCloudSquad(userId: string, squadId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('squads')
    .delete()
    .eq('id', squadId)
    .eq('owner_id', userId);
  return !error;
}

interface RoomRow {
  id: string;
  share_code: string;
  title: string;
  event_date: string;
  rounding_step: number;
  hub_member_id: string | null;
  members: Member[];
  expenses: Expense[];
  paid_transfer_ids: string[];
}

function rowToSplitSession(row: RoomRow): SplitSession {
  const step: RoundingStep =
    row.rounding_step === 1 || row.rounding_step === 5000 ? row.rounding_step : 1000;
  return {
    id: row.id,
    title: row.title ?? '',
    date: row.event_date ?? '',
    roundingStep: step,
    ...(row.hub_member_id ? { hubMemberId: row.hub_member_id } : {}),
    members: Array.isArray(row.members) ? row.members : [],
    expenses: Array.isArray(row.expenses) ? row.expenses : [],
    paidTransferIds: Array.isArray(row.paid_transfer_ids) ? row.paid_transfer_ids : [],
  };
}

export async function fetchCloudRooms(userId: string): Promise<{
  sessions: SplitSession[];
  shareCodes: Record<string, string>;
}> {
  if (!supabase) return { sessions: [], shareCodes: {} };
  const { data, error } = await supabase
    .from('rooms')
    .select(
      'id, share_code, title, event_date, rounding_step, hub_member_id, members, expenses, paid_transfer_ids',
    )
    .eq('owner_id', userId)
    .order('updated_at', { ascending: false });

  if (error || !Array.isArray(data)) return { sessions: [], shareCodes: {} };
  const shareCodes: Record<string, string> = {};
  const sessions = (data as RoomRow[]).map((row) => {
    shareCodes[row.id] = row.share_code;
    return rowToSplitSession(row);
  });
  return { sessions, shareCodes };
}

export async function upsertCloudRoom(
  userId: string,
  session: SplitSession,
  existingShareCode?: string,
): Promise<string | null> {
  if (!supabase) return null;
  const shareCode = existingShareCode || generateShareCode();
  const { data, error } = await supabase
    .from('rooms')
    .upsert({
      id: session.id,
      share_code: shareCode,
      owner_id: userId,
      title: session.title,
      event_date: session.date,
      rounding_step: session.roundingStep,
      hub_member_id: session.hubMemberId ?? null,
      members: session.members,
      expenses: session.expenses,
      paid_transfer_ids: session.paidTransferIds,
      is_public: true,
    })
    .select('share_code')
    .maybeSingle();

  if (error) return null;
  return (data as { share_code?: string } | null)?.share_code ?? shareCode;
}

export async function deleteCloudRoom(userId: string, roomId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('rooms')
    .delete()
    .eq('id', roomId)
    .eq('owner_id', userId);
  return !error;
}

export async function fetchRoomByShareCode(shareCode: string): Promise<SplitSession | null> {
  if (!supabase) return null;
  const cleanCode = shareCode.trim().toLowerCase();
  if (!cleanCode) return null;

  const { data, error } = await supabase.rpc('get_room_by_share_code', {
    p_code: cleanCode,
  });

  if (error || !Array.isArray(data) || data.length === 0) return null;
  return rowToSplitSession(data[0] as RoomRow);
}
