export interface Item {
  id: string;
  name: string;
  nameKey: string;
  createdAt: string;
  updatedAt: string;
  /** 标签：预置用 chores/health/sport，自定义存原文。缺省表示未分类。 */
  tags?: string[];
}

export interface Event {
  id: string;
  itemId: string;
  occurredOn: string;
  createdAt: string;
  updatedAt: string;
  /** 花费金额（分）。缺省表示这一条只记时间。 */
  amountCents?: number;
  /** 下次购买日期（YYYY-MM-DD）。缺省时按历史平均间隔推算。 */
  nextDueOn?: string;
}

export type ThemePreference = 'LIGHT' | 'DARK' | 'SYSTEM';
export type LanguagePreference = 'FOLLOW_SYSTEM' | 'zh-CN' | 'en';

export interface Settings {
  id: 'app';
  theme: ThemePreference;
  language: LanguagePreference;
}

export interface Snapshot {
  items: Item[];
  events: Event[];
  settings: Settings;
}

export type AppErrorCode =
  | 'EMPTY_NAME'
  | 'DUPLICATE_NAME'
  | 'NOT_FOUND'
  | 'DUPLICATE_DATE'
  | 'FUTURE_DATE'
  | 'INVALID_DATE'
  | 'INVALID_AMOUNT'
  | 'INVALID_NEXT_DUE'
  | 'STORAGE_FAILED'
  | 'INVALID_BACKUP'
  | 'TOO_LARGE'
  | 'NAME_TOO_LONG'
  | 'INVALID_TAGS'
  | 'INVALID_SETTINGS'
  | 'CLOUD_NOT_CONFIGURED'
  | 'CLOUD_AUTH'
  | 'CLOUD_NETWORK'
  | 'CLOUD_FAILED';

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly reason: string;

  constructor(code: AppErrorCode, reason: string) {
    super(reason);
    this.name = 'AppError';
    this.code = code;
    this.reason = reason;
  }
}

export const PRESET_TAGS = ['chores', 'health', 'sport'] as const;
export type PresetTag = (typeof PRESET_TAGS)[number];
export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 8;

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  theme: 'SYSTEM',
  language: 'FOLLOW_SYSTEM',
};