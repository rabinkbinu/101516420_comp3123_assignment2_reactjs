import { API_ORIGIN } from '../api/client';

// Dates of joining are stored as UTC midnight, so format them in UTC to avoid
// showing the previous day in time zones west of UTC (e.g. Toronto).
const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
});
const shortDateFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
});
const dateTimeFormatter = new Intl.DateTimeFormat('en-CA', {
  dateStyle: 'medium', timeStyle: 'short',
});
const wholeCurrency = new Intl.NumberFormat('en-CA', {
  style: 'currency', currency: 'CAD', minimumFractionDigits: 0, maximumFractionDigits: 0,
});
const centsCurrency = new Intl.NumberFormat('en-CA', {
  style: 'currency', currency: 'CAD', minimumFractionDigits: 2, maximumFractionDigits: 2,
});
// $95,000 for whole amounts, $68,000.50 when there are cents
const currencyFormatter = {
  format: (n) => (Number.isInteger(Math.round(n * 100) / 100) ? wholeCurrency : centsCurrency).format(n),
};

const toDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatDate = (value) => (toDate(value) ? dateFormatter.format(toDate(value)) : '—');
export const formatShortDate = (value) => (toDate(value) ? shortDateFormatter.format(toDate(value)) : '—');
export const formatDateTime = (value) => (toDate(value) ? dateTimeFormatter.format(toDate(value)) : '—');
export const formatSalary = (value) => (Number.isFinite(Number(value)) ? currencyFormatter.format(Number(value)) : '—');

/** ISO date -> "YYYY-MM-DD" for <input type="date"> */
export const toInputDate = (value) => {
  const d = toDate(value);
  return d ? d.toISOString().slice(0, 10) : '';
};

export const fullName = (employee) => `${employee?.first_name ?? ''} ${employee?.last_name ?? ''}`.trim();

/** The backend stores "/uploads/<file>"; images are served by the backend origin. */
export function resolveImageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}
