import {
  formatCents,
  summarizeSpending,
  totalMonthlyCents,
  type SpendingSummary,
} from '../domain/spending';
import { itemMatchesTag, UNTAGGED_FILTER } from '../domain/tags';
import type { Item, Snapshot } from '../domain/types';
import { t, tagLabel } from '../i18n';
import { el } from './dom';
import { renderTagFilters } from './tag-filters';

export interface StatsState {
  snapshot: Snapshot;
  today: string;
  tagFilter: string | null;
}

export interface StatsActions {
  details(item: Item): void;
  filter(tag: string | null): void;
}

export function renderStats(state: StatsState, actions: StatsActions): HTMLElement {
  const filters = renderTagFilters(state.snapshot.items, state.tagFilter, actions.filter);
  const items = state.snapshot.items.filter((item) =>
    itemMatchesTag(item, state.tagFilter),
  );

  const rows = items.map((item) => ({
    item,
    summary: summarizeSpending(item, state.snapshot.events, state.today),
  }));
  const counted = rows
    .filter(
      (row): row is { item: Item; summary: SpendingSummary & { monthlyCents: number } } =>
        row.summary.monthlyCents !== null,
    )
    .sort((a, b) => b.summary.monthlyCents - a.summary.monthlyCents);
  const noPrice = rows
    .filter((row) => row.summary.pricedCount === 0)
    .map((row) => row.item.name);
  const insufficient = rows
    .filter((row) => row.summary.pricedCount > 0 && row.summary.monthlyCents === null)
    .map((row) => row.item.name);

  const heroLabel =
    state.tagFilter === null
      ? t('statsHeroAll')
      : t('statsHeroTag', {
          tag:
            state.tagFilter === UNTAGGED_FILTER
              ? t('filterUntagged')
              : tagLabel(state.tagFilter),
        });
  const heroValue =
    counted.length > 0 ? formatCents(totalMonthlyCents(counted.map((row) => row.summary))) : '—';
  const hero = el('section', { className: 'stats-hero' }, [
    el('span', { className: 'stats-label', text: heroLabel }),
    el('strong', { className: 'stats-value', text: heroValue }, [
      el('small', { text: ` ${t('statsPerMonth')}` }),
    ]),
    el('span', {
      className: 'stats-hero-sub',
      text: counted.length > 0 ? t('statsHeroSub', { n: counted.length }) : t('statsEmpty'),
    }),
  ]);

  const tagGrid =
    state.tagFilter === null ? renderTagTotals(counted) : null;
  const notes = renderNotes(noPrice, insufficient);

  if (counted.length === 0) {
    return el('section', { className: 'stats-page' }, [
      filters,
      hero,
      ...(tagGrid ? [tagGrid] : []),
      ...(notes ? [notes] : []),
    ]);
  }

  const maxMonthly = counted[0].summary.monthlyCents;
  const list = el(
    'div',
    { className: 'stats-list' },
    counted.map(({ item, summary }) => {
      const pct = Math.max(6, Math.round((summary.monthlyCents / maxMonthly) * 100));
      const parts = [
        t('statsCount', { n: summary.pricedCount }),
        t('statsAvgPrice', {
          price: formatCents(summary.avgPriceCents ?? 0),
        }),
      ];
      if (summary.avgIntervalDays !== null) {
        parts.push(t('statsInterval', { days: summary.avgIntervalDays }));
      }

      const row = el(
        'button',
        {
          className: 'stats-row',
          attrs: {
            type: 'button',
            'aria-label': `${item.name}: ${formatCents(summary.monthlyCents)} ${t('statsPerMonth')}`,
          },
          dataset: { itemDetails: item.id },
        },
        [
          el('div', { className: 'stats-row-head' }, [
            el('span', { className: 'stats-row-name', text: item.name }),
            el('span', { className: 'stats-row-amount' }, [
              document.createTextNode(formatCents(summary.monthlyCents)),
              el('small', { text: ` ${t('statsPerMonth')}` }),
            ]),
          ]),
          el('div', { className: 'stats-bar' }, [
            el('i', { attrs: { style: `width:${pct}%` } }),
          ]),
          el('span', { className: 'stats-row-sub', text: parts.join(' · ') }),
        ],
      );
      row.addEventListener('click', () => actions.details(item));
      return row;
    }),
  );

  return el('section', { className: 'stats-page' }, [
    filters,
    hero,
    ...(tagGrid ? [tagGrid] : []),
    el('h2', { className: 'stats-section-title', text: t('statsSectionTitle') }),
    list,
    ...(notes ? [notes] : []),
  ]);
}

function renderTagTotals(
  counted: { item: Item; summary: SpendingSummary & { monthlyCents: number } }[],
): HTMLElement | null {
  const totals = new Map<string, number>();
  for (const row of counted) {
    for (const tag of row.item.tags ?? []) {
      totals.set(tag, (totals.get(tag) ?? 0) + row.summary.monthlyCents);
    }
  }
  if (totals.size === 0) return null;

  const cards: HTMLElement[] = [];
  for (const [tag, cents] of totals) {
    cards.push(
      el('div', { className: 'stats-tag-card' }, [
        el('strong', { className: 'stats-tag-value', text: formatCents(cents) }),
        el('span', {
          className: 'stats-tag-name',
          text: `${tagLabel(tag)} ${t('statsPerMonth')}`,
        }),
      ]),
    );
  }

  return el('section', { className: 'stats-tags' }, [
    el('h2', { className: 'stats-section-title', text: t('statsTagSection') }),
    el('div', { className: 'stats-tag-grid' }, cards),
    el('p', { className: 'stats-tag-note', text: t('statsTagNote') }),
  ]);
}

function renderNotes(noPrice: string[], insufficient: string[]): HTMLElement | null {
  const lines: string[] = [];
  if (noPrice.length > 0) lines.push(t('statsNoPrice', { names: noPrice.join('、') }));
  if (insufficient.length > 0) {
    lines.push(t('statsInsufficient', { names: insufficient.join('、') }));
  }
  if (lines.length === 0) return null;

  const note = el('div', { className: 'stats-note' });
  for (const line of lines) {
    note.append(el('p', { text: line }));
  }
  return note;
}
