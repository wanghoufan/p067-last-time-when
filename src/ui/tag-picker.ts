import { MAX_TAG_LENGTH, MAX_TAGS, PRESET_TAGS, type PresetTag } from '../domain/types';
import { tagLabel, t } from '../i18n';
import { el } from './dom';

export interface TagPicker {
  node: HTMLElement;
  getTags(): string[];
}

function isPreset(tag: string): tag is PresetTag {
  return (PRESET_TAGS as readonly string[]).includes(tag);
}

function normalizeTag(raw: string): string {
  return raw.trim();
}

export function createTagPicker(initial: string[] = []): TagPicker {
  let selected = initial
    .map(normalizeTag)
    .filter(Boolean)
    .slice(0, MAX_TAGS);

  const chips = el('div', { className: 'tagrow' });
  const customInput = el('input', {
    className: 'text-input tag-input',
    attrs: {
      type: 'text',
      placeholder: t('tagCustomPlaceholder'),
      'aria-label': t('tagCustomPlaceholder'),
      autocomplete: 'off',
      maxlength: String(MAX_TAG_LENGTH * 3),
    },
  });
  customInput.style.display = 'none';

  const commitCustom = (): void => {
    const parts = customInput.value
      .split(/[,，、;；\s]+/)
      .map(normalizeTag)
      .filter(Boolean);
    customInput.value = '';
    customInput.style.display = 'none';
    for (const part of parts) {
      if (part.length > MAX_TAG_LENGTH) continue;
      if (selected.length >= MAX_TAGS) break;
      if (selected.some((tag) => tag.toLowerCase() === part.toLowerCase())) continue;
      selected.push(part);
    }
    paint();
  };

  customInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitCustom();
    }
  });
  customInput.addEventListener('blur', commitCustom);

  function paint(): void {
    chips.replaceChildren();
    const customTags = selected.filter((tag) => !isPreset(tag));
    const allTags = [...PRESET_TAGS, ...customTags];

    for (const tag of allTags) {
      const on = selected.some((candidate) => candidate.toLowerCase() === tag.toLowerCase());
      const chip = el('button', {
        className: `chip-btn${on ? ' is-on' : ''}`,
        attrs: { type: 'button', 'aria-pressed': on ? 'true' : 'false' },
        text: `${on ? '✓ ' : ''}${tagLabel(tag)}`,
      });
      chip.addEventListener('click', () => {
        if (on) {
          selected = selected.filter(
            (candidate) => candidate.toLowerCase() !== tag.toLowerCase(),
          );
        } else {
          if (selected.length >= MAX_TAGS) return;
          selected.push(tag);
        }
        paint();
      });
      chips.append(chip);
    }

    const addChip = el('button', {
      className: 'chip-btn is-ghost',
      attrs: { type: 'button' },
      text: t('tagCustom'),
    });
    addChip.addEventListener('click', () => {
      customInput.style.display = '';
      customInput.focus();
    });
    chips.append(addChip);
  }

  paint();

  const node = el('div', { className: 'tag-picker' }, [chips, customInput]);

  return {
    node,
    getTags: () => [...selected],
  };
}
