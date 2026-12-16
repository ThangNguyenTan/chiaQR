import { describe, expect, it } from 'vitest';
import {
  decodeContributionHash,
  decodeRoomInviteHash,
  decodeSessionFromHash,
  encodeContributionHash,
  encodeRoomInviteHash,
  encodeSessionToHash,
  mergeGuestContribution,
} from '../shareUrl';
import type { GuestContribution, SplitSession } from '../../types/split';

describe('shareUrl', () => {
  it('round-trips a full SplitSession including bank details, weights, VAT, and paid IDs', () => {
    const session: SplitSession = {
      id: 'trip-1',
      title: 'Đà Lạt 3N2Đ',
      date: '2026-12-15',
      roundingStep: 5000,
      hubMemberId: 'm1',
      members: [
        {
          id: 'm1',
          name: 'Hùng',
          bankBin: '970422',
          accountNumber: '0901234567',
          accountName: 'NGUYEN VAN HUNG',
        },
        { id: 'm2', name: 'Minh' },
      ],
      expenses: [
        {
          id: 'e1',
          title: 'Lẩu gà lá é',
          amount: 500000,
          paidById: 'm1',
          splitMode: 'weight',
          participantIds: ['m1', 'm2'],
          weights: { m1: 1, m2: 0.5 },
          tag: 'food',
          vatPercent: 8,
          tipAmount: 20000,
        },
      ],
      paidTransferIds: ['m2__m1'],
    };

    const hash = encodeSessionToHash(session);
    expect(hash.startsWith('#s=')).toBe(true);

    const decoded = decodeSessionFromHash(hash);
    expect(decoded.error).toBeNull();
    expect(decoded.session).toEqual(session);
  });

  it('returns an error cleanly for malformed or truncated hashes', () => {
    const res1 = decodeSessionFromHash('#s=corrupted_garbage_123');
    expect(res1.session).toBeNull();
    expect(res1.error).toBeTruthy();

    const res2 = decodeSessionFromHash('');
    expect(res2.session).toBeNull();
    expect(res2.error).toBeNull();
  });

  it('round-trips room invite (#join=) and guest contribution (#r=) and merges idempotently', () => {
    const room: SplitSession = {
      id: 'room-1',
      title: 'Kèo Nhậu',
      date: '2026-12-15',
      roundingStep: 1000,
      members: [
        { id: 'm1', name: 'Hùng', bankBin: '970422', accountNumber: '0901234567' },
        { id: 'm2', name: 'Tuấn' },
      ],
      expenses: [
        {
          id: 'e1',
          title: 'Lẩu',
          amount: 500000,
          paidById: 'm1',
          splitMode: 'equal',
          participantIds: ['m1', 'm2'],
        },
      ],
      paidTransferIds: [],
    };

    const joinHash = encodeRoomInviteHash(room);
    expect(joinHash.startsWith('#join=')).toBe(true);
    const decodedJoin = decodeRoomInviteHash(joinHash);
    expect(decodedJoin.error).toBeNull();
    expect(decodedJoin.session?.title).toBe('Kèo Nhậu');

    const contribution: GuestContribution = {
      sessionId: 'room-1',
      roomTitle: 'Kèo Nhậu',
      isNewMember: false,
      member: {
        id: 'm2',
        name: 'Tuấn',
        bankBin: '970407',
        accountNumber: '19038889999',
      },
      addedExpenses: [
        {
          id: 'e-karaoke',
          title: 'Karaoke',
          amount: 400000,
          paidById: 'm2',
          splitMode: 'equal',
          participantIds: ['m1', 'm2'],
        },
      ],
    };

    const replyHash = encodeContributionHash(contribution);
    expect(replyHash.startsWith('#r=')).toBe(true);
    const decodedReply = decodeContributionHash(replyHash);
    expect(decodedReply.error).toBeNull();
    expect(decodedReply.contribution).toEqual(contribution);

    const merged1 = mergeGuestContribution(room, contribution);
    expect(merged1.addedExpenseCount).toBe(1);
    expect(merged1.updatedBank).toBe(true);
    expect(merged1.session.expenses).toHaveLength(2);
    expect(merged1.session.members[1].accountNumber).toBe('19038889999');

    // Idempotent second merge does not duplicate expense
    const merged2 = mergeGuestContribution(merged1.session, contribution);
    expect(merged2.addedExpenseCount).toBe(0);
    expect(merged2.session.expenses).toHaveLength(2);
  });
});
