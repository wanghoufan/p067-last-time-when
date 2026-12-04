import { describe, expect, it } from 'vitest';
import {
  formatCents,
  parseAmountToCents,
  summarizeSpending,
  totalMonthlyCents,
} from '../src/domain/spending';
import type { Event, Item } from '../src/domain/types';

const TODAY = '2026-11-13';

const ITEM: Item = {
  id: 'item-1',
  name: '咖啡豆',
  nameKey: '咖啡豆',
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
};

function event(
  id: string,
  occurredOn: string,
  amountCents?: number,
  nextDueOn?: string,
): Event {
  return {
    id,
    itemId: ITEM.id,
    occurredOn,
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    ...(amountCents === undefined ? {} : { amountCents }),
    ...(nextDueOn === undefined ? {} : { nextDueOn }),
  };
}

describe('summarizeSpending', () => {
  it('按覆盖天数折算月均，一个月记三次也正确', () => {
    const summary = summarizeSpending(
      ITEM,
      [
        event('e3', '2026-10-20', 9800, '2026-11-19'),
        event('e1', '2026-08-24', 10200, '2026-09-21'),
        event('e2', '2026-09-21', 9500, '2026-10-20'),
      ],
      TODAY,
    );

    expect(summary.pricedCount).toBe(3);
    expect(summary.totalCents).toBe(29500);
    expect(summary.avgPriceCents).toBe(9833);
    expect(summary.avgIntervalDays).toBe(29);
    expect(summary.nextDueOn).toBe('2026-11-19');
    expect(summary.nextIsEstimate).toBe(false);
    expect(summary.coveredDays).toBe(87);
    expect(summary.monthlyCents).toBe(10172);
  });

  it('没填下次买时按历史平均间隔推算，并标记为推算', () => {
    const summary = summarizeSpending(
      ITEM,
      [event('e1', '2026-10-01', 5000), event('e2', '2026-10-31', 5200)],
      TODAY,
    );

    expect(summary.avgIntervalDays).toBe(30);
    expect(summary.nextDueOn).toBe('2026-11-30');
    expect(summary.nextIsEstimate).toBe(true);
    expect(summary.monthlyCents).toBe(5100);
  });

  it('只有一条带价记录且填了下次买时也能估算', () => {
    const summary = summarizeSpending(
      ITEM,
      [event('e1', '2026-11-06', 1580, '2026-11-16')],
      TODAY,
    );

    expect(summary.monthlyCents).toBe(4740);
    expect(summary.avgIntervalDays).toBeNull();
  });

  it('只有一条带价记录且没有下次买时不猜数字', () => {
    const summary = summarizeSpending(ITEM, [event('e1', '2026-11-06', 1580)], TODAY);

    expect(summary.nextDueOn).toBeNull();
    expect(summary.monthlyCents).toBeNull();
    expect(summary.coveredDays).toBeNull();
  });

  it('不填金额的记录不计入花费，但仍参与下次买与间隔', () => {
    const summary = summarizeSpending(
      ITEM,
      [
        event('e1', '2026-09-01', 5000),
        event('e2', '2026-10-01'),
        event('e3', '2026-10-31'),
      ],
      TODAY,
    );

    expect(summary.pricedCount).toBe(1);
    expect(summary.totalCents).toBe(5000);
    expect(summary.avgIntervalDays).toBe(30);
    expect(summary.lastAmountCents).toBeNull();
    expect(summary.nextDueOn).toBe('2026-11-30');
    expect(summary.coveredDays).toBe(90);
    expect(summary.monthlyCents).toBe(1667);
  });

  it('lastAmountCents 取最近一条带金额的记录作为上次价格', () => {
    const summary = summarizeSpending(
      ITEM,
      [event('e1', '2026-09-01', 5000), event('e2', '2026-10-01', 5200)],
      TODAY,
    );

    expect(summary.lastDate).toBe('2026-10-01');
    expect(summary.lastAmountCents).toBe(5200);
  });
});

describe('金额工具', () => {
  it('formatCents 去掉多余的零', () => {
    expect(formatCents(9800)).toBe('¥98');
    expect(formatCents(1580)).toBe('¥15.8');
    expect(formatCents(1585)).toBe('¥15.85');
    expect(formatCents(10172)).toBe('¥101.72');
  });

  it('parseAmountToCents 接受整数与两位小数', () => {
    expect(parseAmountToCents('98')).toBe(9800);
    expect(parseAmountToCents(' 15.8 ')).toBe(1580);
    expect(parseAmountToCents('15.85')).toBe(1585);
    expect(parseAmountToCents('')).toBeNull();
    expect(() => parseAmountToCents('0')).toThrow();
    expect(() => parseAmountToCents('1.234')).toThrow();
    expect(() => parseAmountToCents('-5')).toThrow();
    expect(() => parseAmountToCents('abc')).toThrow();
  });

  it('totalMonthlyCents 跳过无法估算的项', () => {
    const a = summarizeSpending(ITEM, [event('e1', '2026-10-01', 5000, '2026-10-31')], TODAY);
    const b = summarizeSpending(ITEM, [event('e2', '2026-10-01', 5000)], TODAY);
    expect(totalMonthlyCents([a, b])).toBe(a.monthlyCents);
  });
});
