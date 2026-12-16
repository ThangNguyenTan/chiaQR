import type { CSSProperties } from 'react';

export interface MemberColorSpec {
  hue: number;
  lightBg: string;
  lightFg: string;
  lightDot: string;
  darkBg: string;
  darkFg: string;
  darkDot: string;
}

const CURATED_HUES = [142, 212, 26, 272, 344, 178, 44, 240, 10, 196, 308, 92];
const GOLDEN_ANGLE = 137.50776405;

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function circularHueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return Math.min(diff, 360 - diff);
}

function createSpecForHue(rawHue: number, tier = 0): MemberColorSpec {
  const hue = Math.round(((rawHue % 360) + 360) % 360);
  const isBrightHue = hue >= 42 && hue <= 168;
  const lightSat = Math.max(54, 68 - tier * 6);
  const darkSat = Math.max(66, 84 - tier * 6);
  const lightFgL = (isBrightHue ? 26 : 33) + tier * 2;
  const darkFgL = (isBrightHue ? 74 : 79) - tier * 2;
  const lightBgL = 92 - tier * 2;

  return {
    hue,
    lightBg: `hsl(${hue}, ${lightSat}%, ${lightBgL}%)`,
    lightFg: `hsl(${hue}, ${lightSat}%, ${lightFgL}%)`,
    lightDot: `hsl(${hue}, 70%, 44%)`,
    darkBg: `hsla(${hue}, 76%, 56%, ${0.17 + tier * 0.03})`,
    darkFg: `hsl(${hue}, ${darkSat}%, ${darkFgL}%)`,
    darkDot: `hsl(${hue}, 80%, 64%)`,
  };
}

export function getSingleMemberColor(seed: string): MemberColorSpec {
  const idx = hashString(seed.trim().toLowerCase() || 'member') % CURATED_HUES.length;
  return createSpecForHue(CURATED_HUES[idx], 0);
}

export function buildMemberColorMap(
  members: ReadonlyArray<{ id: string; name: string }>,
): Map<string, MemberColorSpec> {
  const map = new Map<string, MemberColorSpec>();
  const usedHues: number[] = [];
  const usedKeys = new Set<string>();

  members.forEach((member, idx) => {
    const seed = member.name.trim().toLowerCase() || member.id;
    const baseHash = hashString(`${seed}:${member.id}`);
    const tier = Math.floor(idx / CURATED_HUES.length) % 3;

    let chosenHue: number | null = null;

    if (idx < CURATED_HUES.length) {
      const start = hashString(seed) % CURATED_HUES.length;
      for (let offset = 0; offset < CURATED_HUES.length; offset += 1) {
        const candidate = CURATED_HUES[(start + offset) % CURATED_HUES.length];
        const farEnough = usedHues.every((h) => circularHueDistance(h, candidate) >= 22);
        if (farEnough) {
          chosenHue = candidate;
          break;
        }
      }
      if (chosenHue === null) {
        for (let offset = 0; offset < CURATED_HUES.length; offset += 1) {
          const candidate = CURATED_HUES[(start + offset) % CURATED_HUES.length];
          if (!usedHues.includes(candidate)) {
            chosenHue = candidate;
            break;
          }
        }
      }
    }

    if (chosenHue === null) {
      const baseAngle = baseHash % 360;
      let bestHue = Math.round((baseAngle + idx * GOLDEN_ANGLE) % 360);
      let bestMinDist = -1;

      for (let step = 0; step < 36; step += 1) {
        const candidate = Math.round((baseAngle + (idx + step) * GOLDEN_ANGLE) % 360);
        const key = `${candidate}:${tier}`;
        if (usedKeys.has(key)) continue;
        const minDist =
          usedHues.length === 0
            ? 360
            : Math.min(...usedHues.map((h) => circularHueDistance(h, candidate)));
        if (minDist > bestMinDist) {
          bestMinDist = minDist;
          bestHue = candidate;
        }
        if (minDist >= 14) {
          break;
        }
      }
      chosenHue = bestHue;
    }

    let finalHue = chosenHue;
    while (usedKeys.has(`${finalHue}:${tier}`)) {
      finalHue = (finalHue + 11) % 360;
    }

    usedHues.push(finalHue);
    usedKeys.add(`${finalHue}:${tier}`);
    map.set(member.id, createSpecForHue(finalHue, tier));
  });

  return map;
}

export function memberColorVars(spec?: MemberColorSpec): CSSProperties {
  if (!spec) return {};
  return {
    '--mc-bg-l': spec.lightBg,
    '--mc-fg-l': spec.lightFg,
    '--mc-dot-l': spec.lightDot,
    '--mc-bg-d': spec.darkBg,
    '--mc-fg-d': spec.darkFg,
    '--mc-dot-d': spec.darkDot,
  } as CSSProperties;
}
