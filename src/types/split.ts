export interface Member {
  id: string;
  name: string;
  bankBin?: string;
  accountNumber?: string;
  accountName?: string;
}

export type SplitMode = 'equal' | 'weight' | 'exact';

export type ExpenseTag = 'food' | 'drinks' | 'stay' | 'sport' | 'transport' | 'other';

export interface Expense {
  id: string;
  title: string;
  amount: number; // Base amount in VND
  paidById: string;
  splitMode: SplitMode;
  participantIds: string[];
  weights?: Record<string, number>;
  exactShares?: Record<string, number>;
  tag?: ExpenseTag;
  vatPercent?: number;
  servicePercent?: number;
  tipAmount?: number;
}

export interface Transfer {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  exactAmount: number;
  kind?: 'collect' | 'reimburse';
  paid?: boolean;
}

export interface MemberBalance {
  memberId: string;
  totalPaid: number;
  totalOwed: number;
  netBalance: number;
}

export type RoundingStep = 1 | 1000 | 5000;

export interface SplitSession {
  id: string;
  title: string;
  date: string;
  roundingStep: RoundingStep;
  hubMemberId?: string;
  members: Member[];
  expenses: Expense[];
  paidTransferIds: string[];
}

export interface SavedSquad {
  id: string;
  name: string;
  updatedAt: string;
  members: Member[];
}

export type SummaryCardTheme = 'wise-sage' | 'wise-dark' | 'clean-white' | 'forest-mint';

export interface GuestContribution {
  sessionId: string;
  roomTitle: string;
  member: Member;
  isNewMember: boolean;
  addedExpenses: Expense[];
}
