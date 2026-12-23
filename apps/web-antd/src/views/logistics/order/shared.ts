import type { LogisticsApi } from '#/api';

export type LogisticsStatus = LogisticsApi.Status;
export type LogisticsOrder = LogisticsApi.Order;

export const QUERY_URL = 'https://www.trackparcel.de/';
export const LOGISTICS_CODE = 'TRACKPARCELDE';

export const STATUS_FILTER_OPTIONS = [
  { label: '状态', value: '' },
  { label: '待提交', value: 'pending' },
  { label: '更新成功', value: 'success' },
  { label: '更新失败', value: 'failed' },
  { label: '已撤销', value: 'cancelled' },
];

export const STATUS_LABELS: Record<LogisticsStatus, string> = {
  pending: '待提交',
  success: '更新成功',
  failed: '更新失败',
  cancelled: '已撤销',
};

export const STATUS_COLORS: Record<LogisticsStatus, string> = {
  pending: 'default',
  success: 'success',
  failed: 'error',
  cancelled: 'warning',
};
