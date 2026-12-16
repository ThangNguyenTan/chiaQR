import { describe, expect, it } from 'vitest';
import {
  buildMemberColorMap,
  getSingleMemberColor,
  memberColorVars,
} from '../memberColors';

function circularHueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return Math.min(diff, 360 - diff);
}

describe('memberColors', () => {
  it('assigns well-separated distinct hues for a 4-member group', () => {
    const members = [
      { id: 'm1', name: 'An' },
      { id: 'm2', name: 'Bình' },
      { id: 'm3', name: 'Cường' },
      { id: 'm4', name: 'Dũng' },
    ];
    const map = buildMemberColorMap(members);
    expect(map.size).toBe(4);

    const hues = members.map((m) => map.get(m.id)!.hue);
    expect(new Set(hues).size).toBe(4);

    for (let i = 0; i < hues.length; i += 1) {
      for (let j = i + 1; j < hues.length; j += 1) {
        expect(circularHueDistance(hues[i], hues[j])).toBeGreaterThanOrEqual(22);
      }
    }
  });

  it('guarantees zero collisions even for 25 members with similar or duplicate names', () => {
    const members = Array.from({ length: 25 }, (_, i) => ({
      id: `id-${i}`,
      name: i % 3 === 0 ? 'Minh' : `Thành viên ${i + 1}`,
    }));
    const map = buildMemberColorMap(members);
    expect(map.size).toBe(25);

    const uniqueColors = new Set(
      members.map((m) => {
        const spec = map.get(m.id)!;
        return `${spec.lightFg}|${spec.darkFg}`;
      }),
    );
    expect(uniqueColors.size).toBe(25);
  });

  it('is deterministic for the same input list and emits all 6 CSS variables', () => {
    const members = [
      { id: 'a', name: 'Thắng' },
      { id: 'b', name: 'Phúc' },
      { id: 'c', name: 'Tân' },
    ];
    const first = buildMemberColorMap(members);
    const second = buildMemberColorMap(members);

    expect(first.get('a')).toEqual(second.get('a'));
    expect(first.get('b')).toEqual(second.get('b'));
    expect(first.get('c')).toEqual(second.get('c'));

    const vars = memberColorVars(getSingleMemberColor('Thắng')) as Record<string, string>;
    expect(vars['--mc-bg-l']).toBeTruthy();
    expect(vars['--mc-fg-l']).toBeTruthy();
    expect(vars['--mc-dot-l']).toBeTruthy();
    expect(vars['--mc-bg-d']).toBeTruthy();
    expect(vars['--mc-fg-d']).toBeTruthy();
    expect(vars['--mc-dot-d']).toBeTruthy();
  });
});
