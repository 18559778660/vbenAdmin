export function formatCount(value: number) {
  return String(Math.trunc(value));
}

export function formatAmount(value: number) {
  return value.toLocaleString('en-US', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}
