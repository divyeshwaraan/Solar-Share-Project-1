export const inr = (n: number, compact = false): string => {
  if (compact && Math.abs(n) >= 100000) {
    if (Math.abs(n) >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
    return `₹${(n / 100000).toFixed(2)} L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
};

export const kwh = (n: number): string =>
  `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: n < 10 ? 1 : 0 }).format(n)} kWh`;

export const num = (n: number, digits = 0): string =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits }).format(n);

export const monthLabel = (month: string): string => {
  const [y, m] = month.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
};

export const dateLabel = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
