import { BRAND } from '../config/brand';

export function formatPrice(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return `${BRAND.currencySymbol}0`;
  const formatted = Number.isInteger(num)
    ? num.toLocaleString('en-IN')
    : num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${BRAND.currencySymbol}${formatted}`;
}

export function generateSecurePassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$&*!';
  const all = upper + lower + digits + symbols;

  const randomValues = new Uint32Array(length);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(randomValues);
  } else {
    for (let i = 0; i < length; i += 1) {
      randomValues[i] = Math.floor(Math.random() * 1000000);
    }
  }

  const chars = [
    upper[randomValues[0] % upper.length],
    lower[randomValues[1] % lower.length],
    digits[randomValues[2] % digits.length],
    symbols[randomValues[3] % symbols.length],
  ];

  for (let i = 4; i < length; i += 1) {
    chars.push(all[randomValues[i] % all.length]);
  }

  // Deterministic Fisher-Yates shuffle using crypto values
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomValues[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export function formatDateShort(dateStr) {
  if (!dateStr) return 'Never';
  try {
    return new Date(dateStr).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}
