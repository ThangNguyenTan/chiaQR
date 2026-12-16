import { describe, expect, it } from 'vitest';
import {
  calculateSettlement,
  getExactSplitDelta,
  getExpenseTotal,
  getMemberExpenseBreakdown,
} from '../settlement';
import type { SplitSession } from '../../types/split';

describe('settlement engine', () => {
  it('conserves money and minimizes transfers to <= N - 1', () => {
    const session: SplitSession = {
      id: 's1',
      title: 'Đi Nhậu',
      date: '2026-12-15',
      roundingStep: 1,
      members: [
        { id: 'a', name: 'An' },
        { id: 'b', name: 'Bình' },
        { id: 'c', name: 'Chi' },
        { id: 'd', name: 'Dũng' },
      ],
      expenses: [
        {
          id: 'e1',
          title: 'Lẩu',
          amount: 1000000,
          paidById: 'a',
          splitMode: 'equal',
          participantIds: ['a', 'b', 'c', 'd'],
        },
        {
          id: 'e2',
          title: 'Bia',
          amount: 400000,
          paidById: 'b',
          splitMode: 'equal',
          participantIds: ['a', 'b'],
        },
      ],
      paidTransferIds: [],
    };

    const res = calculateSettlement(session);
    expect(res.totalSpend).toBe(1400000);
    const netSum = res.balances.reduce((acc, b) => acc + b.netBalance, 0);
    expect(netSum).toBe(0);
    expect(res.transfers.length).toBeLessThanOrEqual(session.members.length - 1);
    expect(res.savedTransferCount).toBeGreaterThanOrEqual(1);
    expect(res.debtorReceiverCount).toBe(1);
  });

  it('routes all debtors to a single hub receiver even with 3 creditors and 3 debtors', () => {
    const session: SplitSession = {
      id: 's-multi',
      title: 'Đà Lạt 3N2Đ',
      date: '2026-12-15',
      roundingStep: 1,
      members: [
        { id: 'linh', name: 'Linh', bankBin: '970407', accountNumber: '111' },
        { id: 'khoa', name: 'Khoa', bankBin: '970422', accountNumber: '222' },
        { id: 'nam', name: 'Nam', bankBin: '970415', accountNumber: '333' },
        { id: 'thao', name: 'Thảo' },
        { id: 'duc', name: 'Đức' },
        { id: 'mai', name: 'Mai' },
      ],
      expenses: [
        {
          id: 'e1',
          title: 'Homestay',
          amount: 3600000,
          paidById: 'linh',
          splitMode: 'equal',
          participantIds: ['linh', 'khoa', 'nam', 'thao', 'duc', 'mai'],
        },
        {
          id: 'e2',
          title: 'Xe Limousine',
          amount: 2400000,
          paidById: 'khoa',
          splitMode: 'equal',
          participantIds: ['linh', 'khoa', 'nam', 'thao', 'duc', 'mai'],
        },
        {
          id: 'e3',
          title: 'BBQ',
          amount: 1500000,
          paidById: 'nam',
          splitMode: 'equal',
          participantIds: ['linh', 'khoa', 'nam', 'thao', 'duc', 'mai'],
        },
      ],
      paidTransferIds: [],
    };

    const res = calculateSettlement(session);
    // Total 7.5M -> 1.25M/person.
    // Linh +2.35M (Hub), Khoa +1.15M, Nam +0.25M; Thao/Duc/Mai -1.25M each.
    expect(res.hubMemberId).toBe('linh');
    expect(res.debtorReceiverCount).toBe(1);
    expect(res.transfers.length).toBeLessThanOrEqual(session.members.length - 1);

    const collectTransfers = res.transfers.filter((t) => t.kind === 'collect');
    expect(collectTransfers).toHaveLength(3);
    expect(new Set(collectTransfers.map((t) => t.toId))).toEqual(new Set(['linh']));

    // Verify exact cash-flow conservation for every member
    for (const bal of res.balances) {
      const incoming = res.transfers
        .filter((t) => t.toId === bal.memberId)
        .reduce((s, t) => s + t.amount, 0);
      const outgoing = res.transfers
        .filter((t) => t.fromId === bal.memberId)
        .reduce((s, t) => s + t.amount, 0);
      expect(incoming - outgoing).toBe(bal.netBalance);
    }

    // Override hub to Khoa
    const overridden = calculateSettlement({ ...session, hubMemberId: 'khoa' });
    expect(overridden.hubMemberId).toBe('khoa');
    expect(
      new Set(overridden.transfers.filter((t) => t.kind === 'collect').map((t) => t.toId)),
    ).toEqual(new Set(['khoa']));
  });

  it('supports weighted splits (1x / 0.5x) and proportional VAT/service/tip', () => {
    const session: SplitSession = {
      id: 's2',
      title: 'BBQ',
      date: '2026-12-15',
      roundingStep: 1,
      members: [
        { id: 'a', name: 'An' },
        { id: 'b', name: 'Bình' },
      ],
      expenses: [
        {
          id: 'e1',
          title: 'Đồ nướng',
          amount: 200000,
          paidById: 'a',
          splitMode: 'weight',
          participantIds: ['a', 'b'],
          weights: { a: 1, b: 0.5 },
          vatPercent: 10,
          servicePercent: 5,
          tipAmount: 70000,
        },
      ],
      paidTransferIds: [],
    };

    // Base 200k + 15% (30k) + 70k tip = 300k
    expect(getExpenseTotal(session.expenses[0])).toBe(300000);
    const res = calculateSettlement(session);
    expect(res.totalSpend).toBe(300000);
    // Bình owes 0.5 / 1.5 = 1/3 of 300k = 100k
    expect(res.transfers).toHaveLength(1);
    expect(res.transfers[0]).toMatchObject({
      fromId: 'b',
      toId: 'a',
      amount: 100000,
    });
  });

  it('supports exact splits and detects delta warnings', () => {
    const expense = {
      id: 'e-exact',
      title: 'Đặt món riêng',
      amount: 300000,
      paidById: 'a',
      splitMode: 'exact' as const,
      participantIds: ['a', 'b'],
      exactShares: { a: 120000, b: 150000 },
    };
    expect(getExactSplitDelta(expense)).toBe(30000);
  });

  it('applies 1,000đ and 5,000đ rounding cleanly', () => {
    const session: SplitSession = {
      id: 's3',
      title: 'Cà phê',
      date: '2026-12-15',
      roundingStep: 5000,
      members: [
        { id: 'a', name: 'An' },
        { id: 'b', name: 'Bình' },
        { id: 'c', name: 'Chi' },
      ],
      expenses: [
        {
          id: 'e1',
          title: 'Nước',
          amount: 100000,
          paidById: 'a',
          splitMode: 'equal',
          participantIds: ['a', 'b', 'c'],
        },
      ],
      paidTransferIds: [],
    };

    const res = calculateSettlement(session);
    // 33,333đ rounded to nearest 5,000đ -> 35,000đ
    expect(res.transfers[0].amount).toBe(35000);
  });

  it('handles empty expenses gracefully', () => {
    const res = calculateSettlement({
      id: 'empty',
      title: 'Empty',
      date: '2026-12-15',
      roundingStep: 1000,
      members: [{ id: 'a', name: 'An' }],
      expenses: [],
      paidTransferIds: [],
    });
    expect(res.totalSpend).toBe(0);
    expect(res.transfers).toEqual([]);
  });

  it('computes equal breakdown with excluded non-participants', () => {
    const session: SplitSession = {
      id: 'b1',
      title: 'Nhậu',
      date: '2026-12-16',
      roundingStep: 1000,
      members: [
        { id: 'a', name: 'An' },
        { id: 'b', name: 'Bình' },
        { id: 'c', name: 'Chi' },
      ],
      expenses: [
        {
          id: 'food',
          title: 'Lẩu',
          amount: 300000,
          paidById: 'a',
          splitMode: 'equal',
          participantIds: ['a', 'b', 'c'],
        },
        {
          id: 'beer',
          title: 'Bia',
          amount: 200000,
          paidById: 'b',
          splitMode: 'equal',
          participantIds: ['a', 'b'],
        },
      ],
      paidTransferIds: [],
    };

    const chiItems = getMemberExpenseBreakdown(session, 'c');
    expect(chiItems).toHaveLength(2);
    expect(chiItems[0]).toMatchObject({
      expenseId: 'food',
      memberPaid: 0,
      memberShare: 100000,
      participated: true,
    });
    expect(chiItems[1]).toMatchObject({
      expenseId: 'beer',
      memberPaid: 0,
      memberShare: 0,
      participated: false,
    });
  });

  it('computes weight breakdown accurately', () => {
    const session: SplitSession = {
      id: 'b2',
      title: 'Tiệc',
      date: '2026-12-16',
      roundingStep: 1,
      members: [
        { id: 'a', name: 'An' },
        { id: 'b', name: 'Bình' },
      ],
      expenses: [
        {
          id: 'e1',
          title: 'Đồ uống',
          amount: 300000,
          paidById: 'a',
          splitMode: 'weight',
          participantIds: ['a', 'b'],
          weights: { a: 1, b: 0.5 },
        },
      ],
      paidTransferIds: [],
    };

    const binhItems = getMemberExpenseBreakdown(session, 'b');
    expect(binhItems[0]).toMatchObject({
      memberPaid: 0,
      memberShare: 100000,
      participated: true,
      splitMode: 'weight',
    });
  });

  it('distributes VAT and service fee across exact breakdown shares', () => {
    const session: SplitSession = {
      id: 'b3',
      title: 'Nhà hàng',
      date: '2026-12-16',
      roundingStep: 1,
      members: [
        { id: 'a', name: 'An' },
        { id: 'b', name: 'Bình' },
      ],
      expenses: [
        {
          id: 'e1',
          title: 'Steak',
          amount: 500000,
          paidById: 'b',
          splitMode: 'exact',
          participantIds: ['a', 'b'],
          exactShares: { a: 300000, b: 200000 },
          vatPercent: 10,
          servicePercent: 5,
        },
      ],
      paidTransferIds: [],
    };

    const anItems = getMemberExpenseBreakdown(session, 'a');
    expect(anItems[0]).toMatchObject({
      expenseTotal: 575000,
      memberPaid: 0,
      memberShare: 345000,
      participated: true,
    });
  });
});
