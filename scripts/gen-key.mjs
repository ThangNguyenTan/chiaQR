import { SELLER_CONFIG } from '../src/config/seller.ts';

const BASE32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function fnv1a32(input, seed = 0x811c9dc5) {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b) >>> 0;
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35) >>> 0;
  hash ^= hash >>> 16;
  return hash >>> 0;
}

function normalizeOrderTag(orderCode) {
  const cleaned = orderCode
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/U/g, 'V');

  const valid = cleaned
    .split('')
    .filter((ch) => BASE32_ALPHABET.includes(ch))
    .join('');

  if (valid.length >= 4) return valid.slice(-4);
  return valid.padStart(4, '0');
}

function generateLicenseKey(orderCode, salt = SELLER_CONFIG.licenseSalt) {
  const tag = normalizeOrderTag(orderCode);
  const h1 = fnv1a32(`${salt}:${tag}:1`, 0x811c9dc5);
  const h2 = fnv1a32(`${salt}:${tag}:2`, 0x9e3779b9);

  let sig = '';
  for (let i = 0; i < 4; i += 1) {
    sig += BASE32_ALPHABET[(h1 >>> (i * 5)) & 31];
  }
  for (let i = 0; i < 4; i += 1) {
    sig += BASE32_ALPHABET[(h2 >>> (i * 5)) & 31];
  }

  return `CHIA-${tag}-${sig.slice(0, 4)}-${sig.slice(4, 8)}`;
}

function randomOrderCode() {
  let out = 'CQ';
  for (let i = 0; i < 4; i += 1) {
    out += BASE32_ALPHABET[Math.floor(Math.random() * BASE32_ALPHABET.length)];
  }
  return out;
}

const args = process.argv.slice(2);
const orderIdx = args.indexOf('--order');
const orderCode =
  orderIdx !== -1 && args[orderIdx + 1] ? args[orderIdx + 1] : randomOrderCode();

const key = generateLicenseKey(orderCode);
console.log(`Order: ${orderCode}`);
console.log(`Key:   ${key}`);
