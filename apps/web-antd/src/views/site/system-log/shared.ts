export const KIND_OPTIONS = [
  { label: '全部', value: '' },
  { label: '更新代码', value: 'update_code' },
  { label: '支付建单', value: 'gateway_pay' },
  { label: '订单退款', value: 'order_refund' },
  { label: '订单手续费', value: 'order_fee' },
];

export const ACTION_OPTIONS = [
  { label: '全部', value: '' },
  {
    label: '支付建单',
    options: [
      { label: '网关建单', value: 'gateway_pay' },
      { label: '转 B 站 hop', value: 'gateway_hop' },
      { label: 'A站自动审核', value: 'site_a_auto_audit' },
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
  {
    label: '订单退款',
    options: [{ label: '管理端退款', value: 'order_refund' }],
  },
  {
    label: '订单手续费',
    options: [{ label: '查手续费', value: 'order_fee' }],
  },
];

export const ACTION_LABELS: Record<string, string> = {
  gateway_pay: '网关建单',
  gateway_hop: '转 B 站 hop',
  site_a_auto_audit: 'A站自动审核',
  saas_setup: 'saas 配置写入',
  saas_webhook: 'saas 登记回调',
  shell_deploy: '壳包部署',
  shell_webhook: '壳包登记回调',
  order_refund: '管理端退款',
  order_fee: '查手续费',
};

export const RESULT_OPTIONS = [
  { label: '全部', value: '' },
  { label: '成功', value: '1' },
  { label: '失败', value: '0' },
];

export interface ParsedPayload {
  headers: null | Record<string, string>;
  body: unknown;
  raw: string;
}

const FIELD_LABELS: Record<string, string> = {
  AccountInfo: '账号信息',
  InvoiceNumber: '发票号',
  OrderNumber: '订单号',
  Currency: '币种',
  access_token: 'access_token',
  amount: '金额',
  asyn_url: '异步通知',
  billing_address: '账单地址',
  billing_city: '账单城市',
  billing_company: '账单公司',
  billing_country: '账单国家',
  billing_email: '账单邮箱',
  billing_fax: '账单传真',
  billing_firstname: '账单名',
  billing_lastname: '账单姓',
  billing_name: '账单姓名',
  billing_postcode: '账单邮编',
  billing_region: '账单州/省',
  billing_street_address: '账单街道',
  billing_suburb: '账单区',
  billing_telephone: '账单电话',
  cancel_url: '取消地址',
  card_info: '卡信息',
  channel_account: '支付账号',
  channel_account_id: '支付账号ID',
  stripe_account_id: 'Stripe 账号ID',
  stripe_email: 'Stripe 邮箱',
  stripe_business_name: 'Stripe 商户名',
  stripe_account_error: 'Stripe 账号查询失败',
  is_fee: '查手续费',
  transaction_numbers: '交易号列表',
  payment_intent: 'PaymentIntent',
  fee_details: '手续费分项',
  fee_currency: '手续费币种',
  source: '来源',
  pending: '待生成',
  client_ip: '客户 IP',
  client_order_discount: '折扣',
  client_order_subtotal: '小计',
  client_order_total: '订单总额',
  currency: '币种',
  currency_code: '币种',
  customerIp: '客户 IP',
  domain: '域名',
  email: '邮箱',
  getInfoUrl: '查单地址',
  get_order: '订单信息',
  image: '图片',
  link: '链接',
  name: '名称',
  orderNumber: '订单号',
  order_details: '订单明细',
  order_goods: '商品',
  order_no_type: '订单号类型',
  order_time: '下单时间',
  pay_process_url: '支付完成地址',
  payment_code: '支付编码',
  payment_type_info: '支付方式',
  price: '单价',
  qty: '数量',
  result_url: '成功回跳',
  return_url: '回跳地址',
  shipping_address: '收货地址',
  shipping_city: '收货城市',
  shipping_company: '收货公司',
  shipping_country: '收货国家',
  shipping_email: '收货邮箱',
  shipping_fax: '收货传真',
  shipping_fee: '运费',
  shipping_firstname: '收货名',
  shipping_lastname: '收货姓',
  shipping_method_fee: '运费',
  shipping_name: '收货姓名',
  shipping_postcode: '收货邮编',
  shipping_region: '收货州/省',
  shipping_street_address: '收货街道',
  shipping_suburb: '收货区',
  shipping_telephone: '收货电话',
  shop_type: '店铺类型',
  signature: '签名',
  site_mode: '站点模式',
  sku: 'SKU',
  store_domain: '店铺域名',
  store_name: '店铺名',
  sys_url: '系统回调',
  total: '小计',
  frame_id: 'frame_id',
  goods_type: '商品类型',
  ip_whitelist: 'IP 白名单',
  is_return_check: '回跳查单',
};

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] || key;
}

export function parseLogPayload(raw: null | string | undefined): ParsedPayload {
  const text = (raw || '').trim();
  if (!text) {
    return { headers: null, body: null, raw: '' };
  }
  if (text.startsWith('headers:\n') || text === 'headers:') {
    const rest = text.slice('headers:'.length).replace(/^\n/, '');
    const split = rest.split(/\n\nbody:\n?/);
    const headers = parseHeaderBlock(split[0] || '');
    const bodyRaw = (split[1] || '').trim();
    return {
      headers,
      body: bodyRaw ? parseLooseValue(bodyRaw) : null,
      raw: text,
    };
  }
  return { headers: null, body: parseLooseValue(text), raw: text };
}

export function payloadToJsonValue(parsed: ParsedPayload): unknown {
  if (!parsed.raw) {
    return null;
  }
  if (parsed.headers) {
    return { headers: parsed.headers, body: parsed.body };
  }
  return parsed.body;
}

export function prettyJson(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function parseHeaderBlock(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of block.split('\n')) {
    const idx = line.indexOf(':');
    if (idx <= 0) {
      continue;
    }
    const key = line.slice(0, idx).trim();
    if (!key) {
      continue;
    }
    out[key] = line.slice(idx + 1).trim();
  }
  return out;
}

function parseLooseValue(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    return trimmed;
  }
}

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
