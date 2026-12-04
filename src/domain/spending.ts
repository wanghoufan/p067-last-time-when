import { addDays, comparePlainDate, daysBetween } from './date';
import { AppError, type Event, type Item } from './types';

export interface SpendingSummary {
  lastDate: string | null;
  lastAmountCents: number | null;
  pricedCount: number;
  totalCents: number;
  avgPriceCents: number | null;
  avgIntervalDays: number | null;
  nextDueOn: string | null;
  nextIsEstimate: boolean;
  coveredDays: number | null;
  monthlyCents: number | null;
}

function sortedAsc(events: Event[]): Event[] {
  return [...events].sort((a, b) => comparePlainDate(a.occurredOn, b.occurredOn));
}

export function summarizeSpending(
  item: Item,
  events: Event[],
  _today: string,
): SpendingSummary {
  const own = sortedAsc(events.filter((event) => event.itemId === item.id));
  const priced = own.filter(
    (event) => typeof event.amountCents === 'number' && event.amountCents > 0,
  );
  const last = own.length > 0 ? own[own.length - 1] : null;

  const intervals: number[] = [];
  for (let index = 1; index < own.length; index += 1) {
    const gap = daysBetween(own[index - 1].occurredOn, own[index].occurredOn);
    if (gap >= 0) intervals.push(gap);
  }
  const avgIntervalDays =
    intervals.length > 0
      ? Math.round(intervals.reduce((sum, gap) => sum + gap, 0) / intervals.length)
      : null;

  const nextDueOn = last
    ? (last.nextDueOn ?? (avgIntervalDays === null ? null : addDays(last.occurredOn, avgIntervalDays)))
    : null;
  const nextIsEstimate = Boolean(last && !last.nextDueOn && nextDueOn);

  const totalCents = priced.reduce((sum, event) => sum + (event.amountCents ?? 0), 0);
  const avgPriceCents = priced.length > 0 ? Math.round(totalCents / priced.length) : null;

  let coveredDays: number | null = null;
  let monthlyCents: number | null = null;
  if (priced.length > 0 && nextDueOn) {
    const span = daysBetween(priced[0].occurredOn, nextDueOn);
    if (span > 0) {
      coveredDays = span;
      monthlyCents = Math.round((totalCents / span) * 30);
    }
  }

  return {
    lastDate: last ? last.occurredOn : null,
    lastAmountCents:
      last && typeof last.amountCents === 'number' && last.amountCents > 0
        ? last.amountCents
        : null,
    pricedCount: priced.length,
    totalCents,
    avgPriceCents,
    avgIntervalDays,
    nextDueOn,
    nextIsEstimate,
    coveredDays,
    monthlyCents,
  };
}

export function formatCents(cents: number): string {
  const yuan = Math.round(cents) / 100;
  if (Number.isInteger(yuan)) return `¥${yuan}`;
  return `¥${yuan.toFixed(2).replace(/0$/, '')}`;
}

export function totalMonthlyCents(summaries: SpendingSummary[]): number {
  return summaries.reduce((sum, summary) => sum + (summary.monthlyCents ?? 0), 0);
}

export function parseAmountToCents(raw: string): number | null {
  const value = raw.trim();
  if (!value) return null;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(value)) {
    throw new AppError('INVALID_AMOUNT', '金额无效');
  }
  const cents = Math.round(Number(value) * 100);
  if (!Number.isInteger(cents) || cents <= 0) {
    throw new AppError('INVALID_AMOUNT', '金额无效');
  }
  return cents;
}
