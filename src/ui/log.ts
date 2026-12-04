import { comparePlainDate, isValidPlainDate } from '../domain/date';
import { formatCents, parseAmountToCents } from '../domain/spending';
import type { Item, Snapshot } from '../domain/types';
import { messageForError, t } from '../i18n';
import { logEvent } from '../storage/repository';
import { el } from './dom';
import { openSheet } from './sheet';
import { showToast } from './toast';

export interface LogSheetOptions {
  item: Item;
  snapshot: Snapshot;
  today: string;
  onSaved(): Promise<void>;
}

let formSeq = 0;

export function openLogSheet(options: LogSheetOptions): void {
  const todayEvent = options.snapshot.events.find(
    (event) => event.itemId === options.item.id && event.occurredOn === options.today,
  );

  const dateId = `log-date-${++formSeq}`;
  const amountId = `log-amount-${++formSeq}`;
  const errorId = `log-error-${++formSeq}`;

  const dateInput = el('input', {
    className: 'text-input',
    attrs: {
      id: dateId,
      type: 'date',
      max: options.today,
      required: 'required',
      'aria-describedby': errorId,
    },
  });
  dateInput.value = options.today;

  const amountInput = el('input', {
    className: 'text-input money-input',
    attrs: {
      id: amountId,
      type: 'text',
      inputmode: 'decimal',
      autocomplete: 'off',
      placeholder: t('logAmountPlaceholder'),
      'aria-describedby': errorId,
      maxlength: '10',
    },
  });
  if (todayEvent && typeof todayEvent.amountCents === 'number' && todayEvent.amountCents > 0) {
    amountInput.value = formatCents(todayEvent.amountCents).slice(1);
  }

  const errorNode = el('p', {
    className: 'form-error',
    attrs: { id: errorId, role: 'alert', 'aria-live': 'assertive' },
  });

  const cancelButton = el('button', {
    className: 'btn btn-secondary',
    attrs: { type: 'button' },
    text: t('cancel'),
  });
  const saveButton = el('button', {
    className: 'btn btn-primary',
    attrs: { type: 'submit' },
    text: t('save'),
  });

  const form = el('form', { className: 'form' }, [
    el('label', { className: 'field', attrs: { for: dateId } }, [
      el('span', { className: 'field-label', text: t('eventDate') }),
      dateInput,
    ]),
    el('label', { className: 'field', attrs: { for: amountId } }, [
      el('span', { className: 'field-label', text: t('logAmount') }),
      amountInput,
    ]),
    el('p', { className: 'field-hint', text: t('logAmountHint') }),
    errorNode,
    el('div', { className: 'form-actions form-actions--sticky' }, [
      cancelButton,
      saveButton,
    ]),
  ]);

  const sheet = openSheet({
    title: `${t('logTitle')} · ${options.item.name}`,
    content: form,
    closeLabel: t('close'),
    autoFocus: false,
  });

  cancelButton.addEventListener('click', () => sheet.close());

  const showError = (message: string, target: HTMLInputElement = amountInput): void => {
    errorNode.textContent = message;
    target.setAttribute('aria-invalid', 'true');
    target.focus();
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void (async () => {
      errorNode.textContent = '';
      amountInput.removeAttribute('aria-invalid');
      dateInput.removeAttribute('aria-invalid');

      const occurredOn = dateInput.value.trim();
      if (!occurredOn || !isValidPlainDate(occurredOn)) {
        showError(t('error.INVALID_DATE'), dateInput);
        return;
      }
      if (comparePlainDate(occurredOn, options.today) > 0) {
        showError(t('error.FUTURE_DATE'), dateInput);
        return;
      }

      let amountCents: number | undefined;
      try {
        amountCents = parseAmountToCents(amountInput.value) ?? undefined;
      } catch (error) {
        showError(messageForError(error));
        return;
      }

      saveButton.disabled = true;
      saveButton.textContent = t('loading');

      try {
        await logEvent(options.item.id, occurredOn, { amountCents }, options.today);
      } catch (error) {
        showError(messageForError(error));
        saveButton.disabled = false;
        saveButton.textContent = t('save');
        return;
      }

      sheet.close();
      const existedOnDate = options.snapshot.events.some(
        (event) => event.itemId === options.item.id && event.occurredOn === occurredOn,
      );
      if (existedOnDate) {
        showToast(
          amountCents !== undefined
            ? t('toastUpdatedAmount', { amount: formatCents(amountCents) })
            : t('toastUpdatedRecord'),
        );
      } else if (amountCents !== undefined) {
        showToast(
          t('toastLoggedAmount', {
            name: options.item.name,
            amount: formatCents(amountCents),
          }),
        );
      } else {
        showToast(t('toastLoggedNoAmount'));
      }

      try {
        await options.onSaved();
      } catch (error) {
        showToast(messageForError(error));
      }
    })();
  });
}
