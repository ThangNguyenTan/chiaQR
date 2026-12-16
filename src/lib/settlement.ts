import type {
  Expense,
  MemberBalance,
  RoundingStep,
  SplitSession,
  Transfer,
} from '../types/split';

export interface SettlementResult {
  balances: MemberBalance[];
  transfers: Transfer[];
  hubMemberId: string | null;
  creditorIds: string[];
  debtorReceiverCount: number;
  distinctReceiverCount: number;
  naiveTransferCount: number;
  savedTransferCount: number;
  totalSpend: number;
  averagePerPerson: number;
  exactSplitWarnings: Array<{ expenseId: string; title: string; delta: number }>;
}

export function getExpenseTotal(expense: Expense): number {
  const base = Math.max(0, Number(expense.amount) || 0);
  const vat = Math.max(0, Number(expense.vatPercent) || 0);
  const service = Math.max(0, Number(expense.servicePercent) || 0);
  const tip = Math.max(0, Number(expense.tipAmount) || 0);
  return Math.round(base * (1 + (vat + service) / 100) + tip);
}

export function getExactSplitDelta(expense: Expense): number {
  if (expense.splitMode !== 'exact') return 0;
  const sum = Object.values(expense.exactShares ?? {}).reduce(
    (acc, val) => acc + Math.max(0, Number(val) || 0),
    0,
  );
  return Math.round(expense.amount - sum);
}

export function computeExpenseShares(
  expense: Expense,
  validMemberIds: Set<string>,
): Record<string, number> {
  const shares: Record<string, number> = {};
  const total = getExpenseTotal(expense);
  if (total <= 0) return shares;

  if (expense.splitMode === 'equal') {
    const participants = expense.participantIds.filter((id) => validMemberIds.has(id));
    if (participants.length === 0) return shares;
    const perHead = total / participants.length;
    for (const id of participants) {
      shares[id] = perHead;
    }
    return shares;
  }

  if (expense.splitMode === 'weight') {
    const entries = Object.entries(expense.weights ?? {}).filter(
      ([id, w]) => validMemberIds.has(id) && Number(w) > 0,
    );
    const totalWeight = entries.reduce((sum, [, w]) => sum + Number(w), 0);
    if (totalWeight <= 0) return shares;
    for (const [id, w] of entries) {
      shares[id] = (total * Number(w)) / totalWeight;
    }
    return shares;
  }

  // 'exact': distribute any proportional VAT/service/tip across exactShares
  const exactEntries = Object.entries(expense.exactShares ?? {}).filter(
    ([id, val]) => validMemberIds.has(id) && Number(val) > 0,
  );
  const baseExactSum = exactEntries.reduce((sum, [, val]) => sum + Number(val), 0);
  if (baseExactSum <= 0) return shares;

  const multiplier = expense.amount > 0 ? total / expense.amount : 1;
  for (const [id, val] of exactEntries) {
    shares[id] = Number(val) * multiplier;
  }
  return shares;
}

function roundToStep(value: number, step: RoundingStep): number {
  if (step <= 1) return Math.round(value);
  return Math.round(value / step) * step;
}

export function calculateSettlement(session: SplitSession): SettlementResult {
  const memberIds = new Set(session.members.map((m) => m.id));
  const memberMap = new Map(session.members.map((m) => [m.id, m]));
  const paidMap = new Map<string, number>();
  const owedMap = new Map<string, number>();

  for (const member of session.members) {
    paidMap.set(member.id, 0);
    owedMap.set(member.id, 0);
  }

  let totalSpend = 0;
  let naiveTransferCount = 0;
  const exactSplitWarnings: Array<{ expenseId: string; title: string; delta: number }> = [];

  for (const expense of session.expenses) {
    const expenseTotal = getExpenseTotal(expense);
    if (expenseTotal <= 0) continue;

    if (expense.splitMode === 'exact') {
      const delta = getExactSplitDelta(expense);
      if (Math.abs(delta) >= 1) {
        exactSplitWarnings.push({
          expenseId: expense.id,
          title: expense.title,
          delta,
        });
      }
    }

    const shares = computeExpenseShares(expense, memberIds);
    const shareEntries = Object.entries(shares);
    if (shareEntries.length === 0) continue;

    const payerId = memberIds.has(expense.paidById)
      ? expense.paidById
      : session.members[0]?.id;

    if (!payerId) continue;

    totalSpend += expenseTotal;
    paidMap.set(payerId, (paidMap.get(payerId) ?? 0) + expenseTotal);

    for (const [memberId, share] of shareEntries) {
      owedMap.set(memberId, (owedMap.get(memberId) ?? 0) + share);
      if (memberId !== payerId && share > 0.5) {
        naiveTransferCount += 1;
      }
    }
  }

  const balances: MemberBalance[] = session.members.map((member) => {
    const totalPaid = Math.round(paidMap.get(member.id) ?? 0);
    const totalOwed = Math.round(owedMap.get(member.id) ?? 0);
    const rawNet = (paidMap.get(member.id) ?? 0) - (owedMap.get(member.id) ?? 0);
    return {
      memberId: member.id,
      totalPaid,
      totalOwed,
      netBalance: Math.round(rawNet),
    };
  });

  const hasBank = (id: string): number => {
    const m = memberMap.get(id);
    return m?.bankBin && m.accountNumber?.trim() ? 1 : 0;
  };

  const creditors = session.members
    .map((m) => ({
      id: m.id,
      amount: (paidMap.get(m.id) ?? 0) - (owedMap.get(m.id) ?? 0),
    }))
    .filter((entry) => entry.amount > 0.5)
    .sort(
      (a, b) =>
        b.amount - a.amount ||
        hasBank(b.id) - hasBank(a.id) ||
        a.id.localeCompare(b.id),
    );

  const debtors = session.members
    .map((m) => ({
      id: m.id,
      amount: (owedMap.get(m.id) ?? 0) - (paidMap.get(m.id) ?? 0),
    }))
    .filter((entry) => entry.amount > 0.5)
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));

  const paidSet = new Set(session.paidTransferIds);
  const transfers: Transfer[] = [];
  const creditorIds = creditors.map((c) => c.id);
  let hubMemberId: string | null = null;

  if (creditors.length > 0 && debtors.length > 0) {
    const chosenHub =
      (session.hubMemberId && creditors.find((c) => c.id === session.hubMemberId)) ||
      creditors[0];
    hubMemberId = chosenHub.id;

    // Phase 1: Every debtor transfers once to the single Hub collector
    for (const debtor of debtors) {
      const roundedAmount = roundToStep(debtor.amount, session.roundingStep);
      if (roundedAmount > 0 && debtor.amount >= session.roundingStep / 2) {
        const id = `${debtor.id}__${chosenHub.id}`;
        transfers.push({
          id,
          fromId: debtor.id,
          toId: chosenHub.id,
          amount: roundedAmount,
          exactAmount: Math.round(debtor.amount),
          kind: 'collect',
          paid: paidSet.has(id),
        });
      }
    }

    // Phase 2: Hub reimburses any other co-payer creditors
    for (const creditor of creditors) {
      if (creditor.id === chosenHub.id) continue;
      const roundedAmount = roundToStep(creditor.amount, session.roundingStep);
      if (roundedAmount > 0 && creditor.amount >= session.roundingStep / 2) {
        const id = `${chosenHub.id}__${creditor.id}`;
        transfers.push({
          id,
          fromId: chosenHub.id,
          toId: creditor.id,
          amount: roundedAmount,
          exactAmount: Math.round(creditor.amount),
          kind: 'reimburse',
          paid: paidSet.has(id),
        });
      }
    }
  }

  const collectCount = transfers.filter((t) => t.kind === 'collect').length;
  const debtorReceiverCount = collectCount > 0 ? 1 : 0;
  const distinctReceiverCount = new Set(transfers.map((t) => t.toId)).size;
  const savedTransferCount = Math.max(0, naiveTransferCount - transfers.length);
  const averagePerPerson =
    session.members.length > 0 ? Math.round(totalSpend / session.members.length) : 0;

  return {
    balances,
    transfers,
    hubMemberId,
    creditorIds,
    debtorReceiverCount,
    distinctReceiverCount,
    naiveTransferCount,
    savedTransferCount,
    totalSpend,
    averagePerPerson,
    exactSplitWarnings,
  };
}

export interface MemberExpenseItem {
  expenseId: string;
  title: string;
  expenseTotal: number;
  paidByName: string;
  memberPaid: number;
  memberShare: number;
  participated: boolean;
  splitMode: Expense['splitMode'];
}

export function getMemberExpenseBreakdown(
  session: SplitSession,
  memberId: string,
): MemberExpenseItem[] {
  const validMemberIds = new Set(session.members.map((m) => m.id));
  const memberMap = new Map(session.members.map((m) => [m.id, m]));

  return session.expenses
    .map((expense) => {
      const expenseTotal = getExpenseTotal(expense);
      const shares = computeExpenseShares(expense, validMemberIds);
      const rawShare = shares[memberId] ?? 0;
      const memberShare = Math.round(rawShare);
      const memberPaid = expense.paidById === memberId ? expenseTotal : 0;

      return {
        expenseId: expense.id,
        title: expense.title,
        expenseTotal,
        paidByName: memberMap.get(expense.paidById)?.name ?? 'Không rõ',
        memberPaid,
        memberShare,
        participated: rawShare > 0,
        splitMode: expense.splitMode,
      };
    })
    .filter((item) => item.expenseTotal > 0);
}
