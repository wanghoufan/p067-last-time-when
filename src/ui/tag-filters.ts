import { collectItemTags, UNTAGGED_FILTER } from '../domain/tags';
import type { Item } from '../domain/types';
import { t, tagLabel } from '../i18n';
import { el } from './dom';

export function renderTagFilters(
  items: Item[],
  active: string | null,
  onChange: (tag: string | null) => void,
): HTMLElement {
  const tags = collectItemTags(items);
  const hasUntagged = items.some((item) => (item.tags ?? []).length === 0);
  const values: (string | null)[] = [
    null,
    ...tags,
    ...(hasUntagged ? [UNTAGGED_FILTER] : []),
  ];

  const row = el('div', { className: 'filter-row' });
  for (const value of values) {
    const on = active === value;
    const label =
      value === null ? t('filterAll') : value === UNTAGGED_FILTER ? t('filterUntagged') : tagLabel(value);
    const chip = el('button', {
      className: `filter-chip${on ? ' is-on' : ''}`,
      attrs: { type: 'button', 'aria-pressed': on ? 'true' : 'false' },
      text: label,
    });
    chip.addEventListener('click', () => onChange(value));
    row.append(chip);
  }
  return row;
}
