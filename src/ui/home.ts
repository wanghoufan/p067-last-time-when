import { summarizeItem } from '../domain/records';
import { formatCents, summarizeSpending } from '../domain/spending';
import { collectItemTags, itemMatchesTag, UNTAGGED_FILTER } from '../domain/tags';
import { type Item, type Snapshot } from '../domain/types';
import { t, tagLabel, type MessageKey } from '../i18n';
import { el } from './dom';

export const UNTAGGED = UNTAGGED_FILTER;

export interface HomeState {
  snapshot: Snapshot;
  today: string;
  tagFilter: string | null;
}

export interface HomeActions {
  log(item: Item): void;
  details(item: Item): void;
  add(): void;
  filter(tag: string | null): void;
}

type Bucket = 'today' | 'week' | 'month' | 'quarter' | 'halfYear' | 'older';

const BUCKET_ORDER: Bucket[] = ['today', 'week', 'month', 'quarter', 'halfYear', 'older'];

const BUCKET_KEYS: Record<Bucket, MessageKey> = {
  today: 'bucketToday',
  week: 'bucketWeek',
  month: 'bucketMonth',
  quarter: 'bucketQuarter',
  halfYear: 'bucketHalfYear',
  older: 'bucketOlder',
};

let query = '';

function bucketOf(days: number | null): Bucket {
  if (days === null || days <= 0) return days === null ? 'older' : 'today';
  if (days <= 7) return 'week';
  if (days <= 30) return 'month';
  if (days <= 90) return 'quarter';
  if (days <= 180) return 'halfYear';
  return 'older';
}

export function renderHome(state: HomeState, actions: HomeActions): HTMLElement {
  if (state.snapshot.items.length === 0) {
    return el('section', { className: 'home' }, [renderEmpty(actions.add)]);
  }

  const tags = collectItemTags(state.snapshot.items);
  const hasUntagged = state.snapshot.items.some((item) => (item.tags ?? []).length === 0);
  const filterValues: (string | null)[] = [
    null,
    ...tags,
    ...(hasUntagged ? [UNTAGGED] : []),
  ];

  const filters = el('div', { className: 'filter-row' });
  for (const value of filterValues) {
    const active = state.tagFilter === value;
    const label = value === null ? t('filterAll') : value === UNTAGGED ? t('filterUntagged') : tagLabel(value);
    const chip = el('button', {
      className: `filter-chip${active ? ' is-on' : ''}`,
      attrs: { type: 'button', 'aria-pressed': active ? 'true' : 'false' },
      text: label,
    });
    chip.addEventListener('click', () => actions.filter(value));
    filters.append(chip);
  }

  const list = el('div', { className: 'bucket-list' });

  const paint = (): void => {
    const needle = query.trim().toLowerCase();
    const visible = state.snapshot.items
      .filter((item) => itemMatchesTag(item, state.tagFilter))
      .filter((item) => (needle ? item.name.toLowerCase().includes(needle) : true))
      .map((item) => ({
        item,
        summary: summarizeItem(item, state.snapshot.events, state.today),
      }))
      .sort((a, b) => {
        const left = a.summary.elapsedDays ?? Number.MAX_SAFE_INTEGER;
        const right = b.summary.elapsedDays ?? Number.MAX_SAFE_INTEGER;
        return left - right || a.item.name.localeCompare(b.item.name);
      });

    if (visible.length === 0) {
      list.replaceChildren(
        el('p', {
          className: 'empty-hint',
          text: needle ? t('searchEmpty') : t('emptyFilter'),
        }),
      );
      return;
    }

    const groups = new Map<Bucket, Item[]>();
    for (const { item, summary } of visible) {
      const bucket = bucketOf(summary.elapsedDays);
      const bucketItems = groups.get(bucket);
      if (bucketItems) bucketItems.push(item);
      else groups.set(bucket, [item]);
    }

    list.replaceChildren(
      ...BUCKET_ORDER.filter((bucket) => groups.has(bucket)).map((bucket) =>
        el('section', { className: 'bucket' }, [
          el('h2', { className: 'bucket-title', text: t(BUCKET_KEYS[bucket]) }),
          el(
            'div',
            { className: 'item-group' },
            (groups.get(bucket) ?? []).map((item) => renderRow(item, state, actions)),
          ),
        ]),
      ),
    );
  };

  const search = el('input', {
    className: 'search-input',
    attrs: {
      type: 'search',
      placeholder: t('searchPlaceholder'),
      'aria-label': t('searchPlaceholder'),
      autocomplete: 'off',
      spellcheck: 'false',
    },
  });
  search.value = query;
  search.addEventListener('input', () => {
    query = search.value;
    paint();
  });

  paint();

  const addButton = el('button', {
    className: 'btn btn-primary add-button',
    attrs: { type: 'button' },
    text: `＋ ${t('addItem')}`,
  });
  addButton.addEventListener('click', actions.add);

  return el('section', { className: 'home' }, [search, filters, list, addButton]);
}

function renderEmpty(onAdd: () => void): HTMLElement {
  const button = el('button', {
    className: 'btn btn-primary',
    attrs: { type: 'button' },
    text: `＋ ${t('addItem')}`,
  });
  button.addEventListener('click', onAdd);

  return el('div', { className: 'empty-state' }, [
    el('h2', { className: 'empty-title', text: t('emptyHomeTitle') }),
    el('p', { className: 'empty-desc', text: t('emptyHomeDesc') }),
    button,
  ]);
}

function renderRow(item: Item, state: HomeState, actions: HomeActions): HTMLElement {
  const summary = summarizeItem(item, state.snapshot.events, state.today);
  const spend = summarizeSpending(item, state.snapshot.events, state.today);
  const todayEvent = state.snapshot.events.find(
    (event) => event.itemId === item.id && event.occurredOn === state.today,
  );

  const elapsedText =
    summary.elapsedDays === null
      ? '—'
      : summary.elapsedDays === 0
        ? t('todayShort')
        : t('daysAgo', { n: summary.elapsedDays });

  const hasAmountToday =
    todayEvent && typeof todayEvent.amountCents === 'number' && todayEvent.amountCents > 0;
  const logLabel = hasAmountToday ? t('rowEdit') : todayEvent ? t('rowFill') : t('logOnce');

  const main = el(
    'button',
    {
      className: 'row-main',
      attrs: {
        type: 'button',
        'aria-label': `${t('details')}: ${item.name}`,
      },
      dataset: { itemDetails: item.id },
    },
    [
      el('span', { className: 'row-name', text: item.name }),
      spend.lastAmountCents !== null
        ? el('span', { className: 'row-amount', text: formatCents(spend.lastAmountCents) })
        : null,
    ],
  );
  main.addEventListener('click', () => actions.details(item));

  const logButton = el('button', {
    className: 'row-log',
    attrs: { type: 'button', 'aria-label': `${logLabel}: ${item.name}` },
    text: logLabel,
  });
  logButton.addEventListener('click', () => actions.log(item));

  return el('div', { className: 'home-row' }, [
    main,
    el('span', { className: 'row-days', text: elapsedText }),
    logButton,
  ]);
}
