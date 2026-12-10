export const KIND_OPTIONS = [
  { label: '全部', value: '' },
  { label: '更新代码', value: 'update_code' },
  { label: '支付建单', value: 'gateway_pay' },
];

export const ACTION_OPTIONS = [
  { label: '全部', value: '' },
  {
    label: '支付建单',
    options: [
      { label: '网关建单', value: 'gateway_pay' },
      { label: '转 B 站 hop', value: 'gateway_hop' },
    ],
  },
  {
    label: '更新代码',
    options: [
      { label: 'saas 配置写入', value: 'saas_setup' },
      { label: 'saas 登记回调', value: 'saas_webhook' },
      { label: '壳包部署', value: 'shell_deploy' },
      { label: '壳包登记回调', value: 'shell_webhook' },
    ],
  },
];

export const ACTION_LABELS: Record<string, string> = {
  gateway_pay: '网关建单',
  gateway_hop: '转 B 站 hop',
  saas_setup: 'saas 配置写入',
  saas_webhook: 'saas 登记回调',
  shell_deploy: '壳包部署',
  shell_webhook: '壳包登记回调',
};

export const RESULT_OPTIONS = [
  { label: '全部', value: '' },
  { label: '成功', value: '1' },
  { label: '失败', value: '0' },
];
