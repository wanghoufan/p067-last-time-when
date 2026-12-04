import { PRESET_TAGS, type Item } from './types';

export const UNTAGGED_FILTER = '__untagged';

export function collectItemTags(items: Item[]): string[] {
  const seen = new Set<string>();
  const collected: string[] = [];
  for (const item of items) {
    for (const tag of item.tags ?? []) {
      const key = tag.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      collected.push(tag);
    }
  }
  const presets = PRESET_TAGS.filter((tag) => seen.has(tag));
  const others = collected
    .filter((tag) => !(PRESET_TAGS as readonly string[]).includes(tag))
    .sort((a, b) => a.localeCompare(b));
  return [...presets, ...others];
}

export function itemMatchesTag(item: Item, filter: string | null): boolean {
  if (!filter) return true;
  const tags = item.tags ?? [];
  if (filter === UNTAGGED_FILTER) return tags.length === 0;
  return tags.some((tag) => tag.toLowerCase() === filter.toLowerCase());
}
