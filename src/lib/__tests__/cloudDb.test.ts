import { describe, expect, it } from 'vitest';
import type { SavedSquad, SplitSession } from '../../types/split';
import {
  generateShareCode,
  mergeLocalAndCloudSessions,
  mergeLocalAndCloudSquads,
} from '../cloudDb';

describe('cloudDb', () => {
  it('generates unambiguous 8-char alphanumeric share codes', () => {
    const a = generateShareCode();
    const b = generateShareCode();
    expect(a).toHaveLength(8);
    expect(b).toHaveLength(8);
    expect(/^[a-z0-9]+$/.test(a)).toBe(true);
    expect(a).not.toBe(b);
  });

  it('merges local and cloud sessions with cloud taking precedence for matching IDs', () => {
    const localOnly: SplitSession = {
      id: 'room-local',
      title: 'Kèo Local',
      date: '2026-12-16',
      roundingStep: 1000,
      members: [],
      expenses: [],
      paidTransferIds: [],
    };
    const sharedLocal: SplitSession = {
      id: 'room-shared',
      title: 'Old Title',
      date: '2026-12-16',
      roundingStep: 1000,
      members: [],
      expenses: [],
      paidTransferIds: [],
    };
    const sharedCloud: SplitSession = {
      ...sharedLocal,
      title: 'Updated Cloud Title',
    };

    const merged = mergeLocalAndCloudSessions([localOnly, sharedLocal], [sharedCloud]);
    expect(merged).toHaveLength(2);
    expect(merged.find((s) => s.id === 'room-local')?.title).toBe('Kèo Local');
    expect(merged.find((s) => s.id === 'room-shared')?.title).toBe('Updated Cloud Title');
  });

  it('merges local and cloud squads keeping the newest updatedAt', () => {
    const local: SavedSquad[] = [
      { id: 'sq-1', name: 'Local Old', updatedAt: '2026-12-10T00:00:00Z', members: [] },
      { id: 'sq-2', name: 'Local New', updatedAt: '2026-12-16T00:00:00Z', members: [] },
    ];
    const cloud: SavedSquad[] = [
      { id: 'sq-1', name: 'Cloud Newer', updatedAt: '2026-12-15T00:00:00Z', members: [] },
    ];

    const merged = mergeLocalAndCloudSquads(local, cloud);
    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe('sq-2');
    expect(merged[1].name).toBe('Cloud Newer');
  });
});
