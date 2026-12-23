<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type { OrderDetailPreview, ToolbarAction } from './shared';

import type { OrderApi, OrderLogApi } from '#/api';

import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
} from 'ant-design-vue';

import {
  getChannelAccountList,
  getChannelPlatformOptions,
  getCountryList,
  getCurrencyList,
  getMerchantOptions,
  getOrderList,
  getOrderLogList,
  getOrderSummary,
  getSiteAList,
  getSiteBList,
  refundOrder,
  syncOrderFee,
} from '#/api';

import { LOG_TYPE_LABELS } from '../order-log/shared';
import {
  buildOrderDetailPreview,
  CARD_TYPE_OPTIONS,
  CUSTOMER_TYPE_OPTIONS,
  EMPTY_SUMMARY,
  SHIP_STATUS_OPTIONS,
  STATUS_COLORS,
  STATUS_FILTER_OPTIONS,
  STATUS_LABELS,
  TOOLBAR_ACTIONS,
} from './shared';

defineOptions({ name: 'TradeOrderList' });

const { RangePicker } = DatePicker;

const loading = ref(false);
const list = ref<OrderApi.Order[]>([]);
const selectedRowKeys = ref<string[]>([]);
const summary = ref({ ...EMPTY_SUMMARY });

const merchantOptions = ref<{ label: string; value: number }[]>([]);
const payMethodOptions = ref<{ label: string; value: string }[]>([]);
const accountOptions = ref<{ label: string; value: number }[]>([]);
const siteAOptions = ref<{ label: string; value: string }[]>([]);
const siteBOptions = ref<{ label: string; value: string }[]>([]);
const currencyOptions = ref<{ label: string; value: string }[]>([]);
const countryOptions = ref<{ label: string; value: string }[]>([]);

const logModalOpen = ref(false);
const logModalTitle = ref('订单日志');
const logLoading = ref(false);
const logList = ref<OrderLogApi.OrderLog[]>([]);

const feeModalOpen = ref(false);
const feeModalTitle = ref('手续费详情');
const feeLoading = ref(false);
const feeRow = ref<null | OrderApi.Order>(null);

const detailModalOpen = ref(false);
const detail = ref<null | OrderDetailPreview>(null);

const paymentColumns = [
  { title: '所属支付', dataIndex: 'provider', key: 'provider', width: 100 },
  { title: '交易状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '支付信息', dataIndex: 'payInfo', key: 'payInfo', ellipsis: true },
  { title: '添加时间', dataIndex: 'createdAt', key: 'createdAt', width: 170 },
  {
    title: '所属账号',
    dataIndex: 'accountName',
    key: 'accountName',
    width: 180,
  },
  { title: '所属壳站', dataIndex: 'siteB', key: 'siteB', width: 160 },
];

const goodsColumns = [
  { title: '商品名', dataIndex: 'name', key: 'name' },
  { title: 'SKU', dataIndex: 'sku', key: 'sku', minWidth: 280 },
  { title: '价格', dataIndex: 'price', key: 'price', width: 100 },
  { title: '数量', dataIndex: 'quantity', key: 'quantity', width: 80 },
  { title: '总价', dataIndex: 'total', key: 'total', width: 100 },
  { title: '尺寸', dataIndex: 'size', key: 'size', width: 100 },
];

const logColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 90 },
  { title: '订单ID', dataIndex: 'orderId', key: 'orderId', width: 200 },
  { title: '类型', key: 'type', width: 100 },
  { title: '备注', dataIndex: 'remark', key: 'remark', ellipsis: true },
  { title: '时间', dataIndex: 'createdAt', key: 'createdAt', width: 170 },
];

const pagination = reactive({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (total: number) => `共 ${total} 条`,
});

/** 搜索表单：下拉已接真实数据，暂不参与接口筛选 */
const searchForm = reactive({
  merchant: undefined as number | undefined,
  email: '',
  phone: '',
  ip: '',
  orderNo: '',
  siteA: undefined as string | undefined,
  status: '' as '' | string,
  customerType: '' as '' | string,
  originPayMethod: undefined as string | undefined,
  payMethod: undefined as string | undefined,
  accountId: undefined as number | undefined,
  siteB: undefined as string | undefined,
  paidRange: undefined as [Dayjs, Dayjs] | undefined,
  createdRange: undefined as [Dayjs, Dayjs] | undefined,
  shipStatus: '' as '' | string,
  country: undefined as string | undefined,
  currency: undefined as string | undefined,
  minAmount: '',
  maxAmount: '',
  cardBin: '',
  cardType: '' as '' | string,
  billNo: '',
  logisticsNo: '',
  transactionNo: '',
});

const summaryColumns = [
  {
    title: '交易笔数',
    dataIndex: 'totalCount',
    key: 'totalCount',
    align: 'center' as const,
  },
  {
    title: '未付笔数',
    dataIndex: 'unpaidCount',
    key: 'unpaidCount',
    align: 'center' as const,
  },
  {
    title: '失败笔数',
    dataIndex: 'failedCount',
    key: 'failedCount',
    align: 'center' as const,
  },
  {
    title: '成功笔数',
    dataIndex: 'successCount',
    key: 'successCount',
    align: 'center' as const,
  },
  {
    title: '支付率',
    dataIndex: 'payRate',
    key: 'payRate',
    align: 'center' as const,
  },
  {
    title: '成功率',
    dataIndex: 'successRate',
    key: 'successRate',
    align: 'center' as const,
  },
  {
    title: '总计',
    dataIndex: 'totalRate',
    key: 'totalRate',
    align: 'center' as const,
  },
  {
    title: '收款金额(USD)',
    dataIndex: 'amountUsd',
    key: 'amountUsd',
    align: 'center' as const,
  },
];

const columns = [
  {
    title: '操作',
    key: 'actions',
    width: 144,
    fixed: 'left' as const,
  },
  {
    // 数字自增序号 sn，不是支付中心单号 pc_
    title: 'ID',
    dataIndex: 'sn',
    key: 'sn',
    width: 80,
  },
  {
    title: '商家',
    dataIndex: 'merchantName',
    key: 'merchantName',
    width: 120,
  },
  {
    // 商家/A站单号，不是支付中心单号 pc_
    title: '订单号',
    dataIndex: 'merchantOrder',
    key: 'merchantOrder',
    width: 220,
  },
  {
    title: '交易号',
    dataIndex: 'providerRef',
    key: 'providerRef',
    width: 200,
  },
  {
    title: 'B站',
    dataIndex: 'siteB',
    key: 'siteB',
    width: 160,
  },
  {
    title: '支付通道',
    dataIndex: 'channel',
    key: 'channel',
    width: 240,
  },
  {
    title: '支付账号',
    dataIndex: 'accountName',
    key: 'accountName',
    width: 220,
  },
  {
    title: '网站金额',
    dataIndex: 'siteAmount',
    key: 'siteAmount',
    width: 110,
  },
  {
    title: '交易金额',
    dataIndex: 'tradeAmount',
    key: 'tradeAmount',
    width: 110,
  },
  {
    title: '结算金额',
    dataIndex: 'settleAmount',
    key: 'settleAmount',
    width: 140,
  },
  {
    title: '手续费',
    key: 'fee',
    width: 120,
  },
  {
    title: '美元偏差',
    dataIndex: 'usdDiff',
    key: 'usdDiff',
    width: 100,
  },
  {
    title: '下单站点',
    dataIndex: 'merchantSite',
    key: 'merchantSite',
    width: 180,
  },
  {
    title: '创建时间',
    dataIndex: 'createdAt',
    key: 'createdAt',
    width: 170,
  },
  {
    title: '交易状态',
    key: 'status',
    width: 100,
    fixed: 'right' as const,
  },
];

function onSelectionChange(keys: (number | string)[]) {
  selectedRowKeys.value = keys.map(String);
}

function onTableChange(pag: { current?: number; pageSize?: number }) {
  if (pag.pageSize && pag.pageSize !== pagination.pageSize) {
    pagination.pageSize = pag.pageSize;
    pagination.current = 1;
    return;
  }
  if (pag.current) {
    pagination.current = pag.current;
  }
}

function buildOrderListParams(): OrderApi.ListParams {
  const params: OrderApi.ListParams = {};
  if (searchForm.merchant) {
    params.merchantId = searchForm.merchant;
  }
  if (searchForm.email.trim()) {
    params.email = searchForm.email.trim();
  }
  if (searchForm.phone.trim()) {
    params.phone = searchForm.phone.trim();
  }
  if (searchForm.ip.trim()) {
    params.ip = searchForm.ip.trim();
  }
  if (searchForm.orderNo.trim()) {
    params.orderNo = searchForm.orderNo.trim();
  }
  if (searchForm.siteA) {
    params.siteA = searchForm.siteA;
  }
  if (searchForm.status) {
    params.status = searchForm.status as OrderApi.Status;
  }
  if (searchForm.payMethod) {
    params.payMethod = searchForm.payMethod;
  }
  if (searchForm.accountId) {
    params.accountId = searchForm.accountId;
  }
  if (searchForm.siteB) {
    params.siteB = searchForm.siteB;
  }
  if (searchForm.createdRange?.[0] && searchForm.createdRange?.[1]) {
    params.createdFrom = searchForm.createdRange[0].format(
      'YYYY-MM-DD HH:mm:ss',
    );
    params.createdTo = searchForm.createdRange[1].format('YYYY-MM-DD HH:mm:ss');
  }
  if (searchForm.country) {
    params.country = searchForm.country;
  }
  if (searchForm.currency) {
    params.currency = searchForm.currency;
  }
  if (searchForm.minAmount.trim()) {
    params.minAmount = searchForm.minAmount.trim();
  }
  if (searchForm.maxAmount.trim()) {
    params.maxAmount = searchForm.maxAmount.trim();
  }
  if (searchForm.transactionNo.trim()) {
    params.transactionNo = searchForm.transactionNo.trim();
  }
  return params;
}

function handleSearch() {
  pagination.current = 1;
  void loadList();
}

function resetSearch() {
  searchForm.merchant = undefined;
  searchForm.email = '';
  searchForm.phone = '';
  searchForm.ip = '';
  searchForm.orderNo = '';
  searchForm.siteA = undefined;
  searchForm.status = '';
  searchForm.customerType = '';
  searchForm.originPayMethod = undefined;
  searchForm.payMethod = undefined;
  searchForm.accountId = undefined;
  searchForm.siteB = undefined;
  searchForm.paidRange = undefined;
  searchForm.createdRange = undefined;
  searchForm.shipStatus = '';
  searchForm.country = undefined;
  searchForm.currency = undefined;
  searchForm.minAmount = '';
  searchForm.maxAmount = '';
  searchForm.cardBin = '';
  searchForm.cardType = '';
  searchForm.billNo = '';
  searchForm.logisticsNo = '';
  searchForm.transactionNo = '';
  pagination.current = 1;
  void loadList();
}

function csvEscape(value: unknown): string {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function downloadCsv(filename: string, rows: string[][]) {
  const content = rows
    .map((row) => row.map((cell) => csvEscape(cell)).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${content}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function exportOrders() {
  try {
    const rows = await getOrderList(buildOrderListParams());
    if (rows.length === 0) {
      message.warning('当前筛选条件下没有可导出的订单');
      return;
    }
    const header = [
      'ID',
      '商家',
      '订单号',
      '支付中心单号',
      '交易号',
      'B站',
      '支付通道',
      '支付方式',
      '支付账号',
      '网站金额',
      '交易金额',
      '结算金额',
      '手续费',
      '美元偏差',
      '货币',
      '下单站点',
      '客户姓名',
      '邮箱',
      '电话',
      'IP',
      '账单国家',
      '交易状态',
      '返回信息',
      '创建时间',
      '更新时间',
    ];
    const data = rows.map((row) => [
      row.sn ? String(row.sn) : '',
      row.merchantName || '',
      row.merchantOrder || '',
      row.id || '',
      row.providerRef || '',
      row.siteB || '',
      [row.channel, row.accountDisplay].filter(Boolean).join(' '),
      row.provider || '',
      row.accountName || '',
      row.siteAmount || '',
      row.tradeAmount || '',
      row.settleAmount || '',
      row.fee || '',
      row.usdDiff || '',
      (row.currency || '').toUpperCase(),
      row.merchantSite || '',
      row.customerName || '',
      row.customerEmail || '',
      row.customerPhone || '',
      row.customerIp || '',
      row.billCountry || '',
      STATUS_LABELS[row.status] || row.status || '',
      row.errorMessage || '',
      row.createdAt || '',
      row.updatedAt || '',
    ]);
    const stamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replaceAll('T', '_')
      .replaceAll(':', '');
    downloadCsv(`订单导出_${stamp}.csv`, [header, ...data]);
    message.success(`已导出 ${rows.length} 条订单`);
  } catch {
    message.error('订单导出失败');
  }
}

function onToolbarAction(action: ToolbarAction) {
  if (action.key === 'export') {
    void exportOrders();
    return;
  }
  message.info(`${action.label}（暂未接入）`);
}

function onViewDetail(row: OrderApi.Order) {
  detail.value = buildOrderDetailPreview(row);
  detailModalOpen.value = true;
}

async function onViewLogs(row: OrderApi.Order) {
  const orderNo = (row.merchantOrder || '').trim();
  if (!orderNo) {
    message.warning('该订单没有订单号，无法查询日志');
    return;
  }
  logModalTitle.value = `订单日志 - ${orderNo}`;
  logModalOpen.value = true;
  logLoading.value = true;
  logList.value = [];
  try {
    logList.value = await getOrderLogList({ orderNo });
  } catch {
    message.error('加载订单日志失败');
  } finally {
    logLoading.value = false;
  }
}

function canRefund(row: OrderApi.Order) {
  return (
    row.status === 'paid' &&
    String(row.providerRef || '')
      .trim()
      .startsWith('pi_')
  );
}

function canViewFee(row: OrderApi.Order) {
  const status = row.status;
  if (status !== 'paid' && status !== 'refunding' && status !== 'refunded') {
    return false;
  }
  return String(row.providerRef || '')
    .trim()
    .startsWith('pi_');
}

function formatFeeMinor(amount: number, currency: string) {
  const code = String(currency || '')
    .trim()
    .toUpperCase();
  const major = Number(amount || 0) / 100;
  if (!code) {
    return major.toFixed(2);
  }
  return `${code} ${major.toFixed(2)}`;
}

function patchOrderInList(updated: OrderApi.Order) {
  const idx = list.value.findIndex((item) => item.id === updated.id);
  if (idx !== -1) {
    list.value[idx] = { ...list.value[idx], ...updated };
  }
}

async function onViewFee(row: OrderApi.Order) {
  feeRow.value = row;
  feeModalTitle.value = `手续费详情 · ${row.merchantOrder || row.id}`;
  feeModalOpen.value = true;
  if ((row.feeDetails?.length || 0) > 0 || (row.feeAmount || 0) > 0) {
    return;
  }
  feeLoading.value = true;
  try {
    const updated = await syncOrderFee(row.id);
    feeRow.value = updated;
    patchOrderInList(updated);
  } catch (error: any) {
    message.warning(error?.message || error?.msg || '暂未获取到手续费');
  } finally {
    feeLoading.value = false;
  }
}

async function onRefreshFee() {
  const row = feeRow.value;
  if (!row?.id) {
    return;
  }
  feeLoading.value = true;
  try {
    const updated = await syncOrderFee(row.id);
    feeRow.value = updated;
    patchOrderInList(updated);
    message.success('手续费已更新');
  } catch (error: any) {
    message.error(error?.message || error?.msg || '刷新手续费失败');
  } finally {
    feeLoading.value = false;
  }
}

function onRefund(row: OrderApi.Order) {
  if (!canRefund(row)) {
    message.warning('仅已支付且有 pi_ 交易号的订单可退款');
    return;
  }
  Modal.confirm({
    title: '确认退款',
    content: `确定对订单 ${row.merchantOrder || row.id} 发起全额退款（${row.siteAmount || '-'}）？`,
    okText: '确认退款',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      try {
        await refundOrder(row.id);
        message.success('退款已提交');
        await loadList();
      } catch (error: any) {
        message.error(error?.message || error?.msg || '退款失败');
        throw error;
      }
    },
  });
}

async function loadFilterOptions() {
  const [
    merchants,
    platforms,
    accounts,
    siteAs,
    siteBs,
    currencies,
    countries,
  ] = await Promise.all([
    getMerchantOptions(),
    getChannelPlatformOptions(),
    getChannelAccountList(),
    getSiteAList(),
    getSiteBList(),
    getCurrencyList(),
    getCountryList(),
  ]);

  merchantOptions.value = merchants.map((item) => {
    const name = item.name || item.account || `#${item.id}`;
    const label =
      item.account && item.name && item.account !== item.name
        ? `${item.name} (${item.account})`
        : name;
    return { label, value: item.id };
  });

  payMethodOptions.value = platforms.map((item) => ({
    label: item.label || item.code || `#${item.id}`,
    value: item.code,
  }));

  accountOptions.value = accounts.map((item) => {
    const label =
      (item.alias || '').trim() ||
      (item.accountNo || '').trim() ||
      `#${item.id}`;
    return { label, value: item.id };
  });

  siteAOptions.value = siteAs
    .map((item) => {
      const domain = (item.domain || '').trim();
      return {
        label: domain || `#${item.id}`,
        value: domain || String(item.id),
      };
    })
    .filter((item) => item.value);

  siteBOptions.value = siteBs
    .map((item) => {
      const domain = (item.domain || '').trim();
      return {
        label: domain || `#${item.id}`,
        value: domain || String(item.id),
      };
    })
    .filter((item) => item.value);

  currencyOptions.value = currencies.map((item) => {
    const code = (item.code || '').trim().toUpperCase();
    const name = (item.name || '').trim();
    return {
      label:
        name && name !== code ? `${name} (${code})` : code || `#${item.id}`,
      value: code,
    };
  });

  countryOptions.value = countries.map((item) => {
    const code = (item.code || '').trim().toUpperCase();
    const name = (item.name || '').trim();
    return {
      label:
        name && name !== code ? `${name} (${code})` : code || `#${item.id}`,
      value: code,
    };
  });
}

async function loadList() {
  loading.value = true;
  try {
    const params = buildOrderListParams();
    const [orders, orderSummary] = await Promise.all([
      getOrderList(params),
      getOrderSummary(),
    ]);
    list.value = orders;
    summary.value = {
      totalCount: orderSummary.totalCount ?? 0,
      unpaidCount: orderSummary.unpaidCount ?? 0,
      failedCount: orderSummary.failedCount ?? 0,
      successCount: orderSummary.successCount ?? 0,
      payRate: orderSummary.payRate || '0%',
      successRate: orderSummary.successRate || '0%',
      totalRate: orderSummary.totalRate || '0%',
      amountUsd: orderSummary.amountUsd || '0.00',
    };
  } catch {
    message.error('加载订单失败');
  } finally {
    loading.value = false;
  }
}

const orderTableWrapRef = ref<HTMLElement | null>(null);
let detachOrderTableDrag: (() => void) | null = null;

function isOrderTableInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) {
    return false;
  }
  return !!target.closest(
    'button, a, input, textarea, select, label, .ant-btn, .ant-checkbox-wrapper, .ant-checkbox, .ant-pagination, [role="button"]',
  );
}

function bindOrderTableDragScroll() {
  detachOrderTableDrag?.();
  detachOrderTableDrag = null;
  const root = orderTableWrapRef.value;
  if (!root) {
    return;
  }
  const scroller =
    (root.querySelector('.ant-table-content') as HTMLElement | null) ||
    (root.querySelector('.ant-table-body') as HTMLElement | null);
  if (!scroller) {
    return;
  }

  let dragging = false;
  let moved = false;
  let startX = 0;
  let startScrollLeft = 0;

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || isOrderTableInteractiveTarget(event.target)) {
      return;
    }
    dragging = true;
    moved = false;
    startX = event.clientX;
    startScrollLeft = scroller.scrollLeft;
    scroller.classList.add('is-drag-scrolling');
    try {
      scroller.setPointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!dragging) {
      return;
    }
    const dx = event.clientX - startX;
    if (Math.abs(dx) > 3) {
      moved = true;
    }
    scroller.scrollLeft = startScrollLeft - dx;
    if (moved) {
      event.preventDefault();
    }
  };

  const endDrag = (event: PointerEvent) => {
    if (!dragging) {
      return;
    }
    dragging = false;
    scroller.classList.remove('is-drag-scrolling');
    try {
      scroller.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  };

  const onClickCapture = (event: MouseEvent) => {
    if (!moved) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    moved = false;
  };

  scroller.addEventListener('pointerdown', onPointerDown);
  scroller.addEventListener('pointermove', onPointerMove);
  scroller.addEventListener('pointerup', endDrag);
  scroller.addEventListener('pointercancel', endDrag);
  scroller.addEventListener('click', onClickCapture, true);

  detachOrderTableDrag = () => {
    scroller.removeEventListener('pointerdown', onPointerDown);
    scroller.removeEventListener('pointermove', onPointerMove);
    scroller.removeEventListener('pointerup', endDrag);
    scroller.removeEventListener('pointercancel', endDrag);
    scroller.removeEventListener('click', onClickCapture, true);
    scroller.classList.remove('is-drag-scrolling');
  };
}

watch(loading, async (value) => {
  if (value) {
    return;
  }
  await nextTick();
  bindOrderTableDragScroll();
});

onBeforeUnmount(() => {
  detachOrderTableDrag?.();
  detachOrderTableDrag = null;
});

onMounted(() => {
  void loadFilterOptions().catch(() => {
    message.error('加载筛选项失败');
  });
  void loadList();
});
</script>

<template>
  <Page auto-content-height>
    <Card class="mb-4" :bordered="false">
      <Form
        :label-col="{ flex: '0 0 88px' }"
        :wrapper-col="{ flex: '1 1 0' }"
        class="trade-order-search"
      >
        <Row :gutter="[16, 8]">
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="商户">
              <Select
                v-model:value="searchForm.merchant"
                :options="merchantOptions"
                allow-clear
                class="w-full"
                option-filter-prop="label"
                placeholder="请选择"
                show-search
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="邮箱">
              <Input
                v-model:value="searchForm.email"
                allow-clear
                placeholder="请输入"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="电话">
              <Input
                v-model:value="searchForm.phone"
                allow-clear
                placeholder="请输入"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="IP">
              <Input
                v-model:value="searchForm.ip"
                allow-clear
                placeholder="请输入"
              />
            </FormItem>
          </Col>

          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="订单号">
              <Input
                v-model:value="searchForm.orderNo"
                allow-clear
                placeholder="请输入"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="下单站点">
              <Select
                v-model:value="searchForm.siteA"
                :options="siteAOptions"
                allow-clear
                class="w-full"
                option-filter-prop="label"
                placeholder="请选择"
                show-search
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="状态">
              <Select
                v-model:value="searchForm.status"
                :options="STATUS_FILTER_OPTIONS"
                allow-clear
                class="w-full"
                placeholder="请选择"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="顾客类型">
              <Select
                v-model:value="searchForm.customerType"
                :options="CUSTOMER_TYPE_OPTIONS"
                allow-clear
                class="w-full"
                disabled
                placeholder="暂无数据"
              />
            </FormItem>
          </Col>

          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="原支付方式">
              <Select
                v-model:value="searchForm.originPayMethod"
                :options="payMethodOptions"
                allow-clear
                class="w-full"
                disabled
                placeholder="暂无数据"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="支付方式">
              <Select
                v-model:value="searchForm.payMethod"
                :options="payMethodOptions"
                allow-clear
                class="w-full"
                option-filter-prop="label"
                placeholder="请选择"
                show-search
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="账号">
              <Select
                v-model:value="searchForm.accountId"
                :options="accountOptions"
                allow-clear
                class="w-full"
                option-filter-prop="label"
                placeholder="请选择"
                show-search
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="支付B站">
              <Select
                v-model:value="searchForm.siteB"
                :options="siteBOptions"
                allow-clear
                class="w-full"
                option-filter-prop="label"
                placeholder="请选择"
                show-search
              />
            </FormItem>
          </Col>

          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="支付时间">
              <RangePicker
                v-model:value="searchForm.paidRange"
                class="w-full"
                disabled
                show-time
                format="YYYY-MM-DD HH:mm:ss"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="添加时间">
              <RangePicker
                v-model:value="searchForm.createdRange"
                class="w-full"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="发货状态">
              <Select
                v-model:value="searchForm.shipStatus"
                :options="SHIP_STATUS_OPTIONS"
                allow-clear
                class="w-full"
                disabled
                placeholder="暂无数据"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="国家">
              <Select
                v-model:value="searchForm.country"
                :options="countryOptions"
                allow-clear
                class="w-full"
                option-filter-prop="label"
                placeholder="请选择"
                show-search
              />
            </FormItem>
          </Col>

          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="货币">
              <Select
                v-model:value="searchForm.currency"
                :options="currencyOptions"
                allow-clear
                class="w-full"
                option-filter-prop="label"
                placeholder="请选择"
                show-search
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="最小金额">
              <Input
                v-model:value="searchForm.minAmount"
                allow-clear
                placeholder="请输入"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="最大金额">
              <Input
                v-model:value="searchForm.maxAmount"
                allow-clear
                placeholder="请输入"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="卡头">
              <Input
                v-model:value="searchForm.cardBin"
                allow-clear
                disabled
                placeholder="暂无数据"
              />
            </FormItem>
          </Col>

          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="卡类型">
              <Select
                v-model:value="searchForm.cardType"
                :options="CARD_TYPE_OPTIONS"
                allow-clear
                class="w-full"
                disabled
                placeholder="暂无数据"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="账单号">
              <Input
                v-model:value="searchForm.billNo"
                allow-clear
                disabled
                placeholder="暂无数据"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="物流单号">
              <Input
                v-model:value="searchForm.logisticsNo"
                allow-clear
                disabled
                placeholder="暂无数据"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="交易号">
              <Input
                v-model:value="searchForm.transactionNo"
                allow-clear
                placeholder="请输入"
              />
            </FormItem>
          </Col>
        </Row>

        <FormItem :wrapper-col="{ flex: '1 1 0' }" class="!mb-0">
          <Space>
            <Button type="primary" @click="handleSearch">
              <template #icon>
                <IconifyIcon icon="lucide:search" />
              </template>
              搜索
            </Button>
            <Button @click="resetSearch">
              <template #icon>
                <IconifyIcon icon="lucide:rotate-ccw" />
              </template>
              重置
            </Button>
          </Space>
        </FormItem>
      </Form>
    </Card>

    <Card class="mb-4" :bordered="false">
      <Table
        :columns="summaryColumns"
        :data-source="[summary]"
        :pagination="false"
        bordered
        class="mb-4"
        row-key="totalCount"
        size="small"
      />
      <Space wrap :size="[8, 8]">
        <Button
          v-for="action in TOOLBAR_ACTIONS"
          :key="action.key"
          :type="action.tone === 'primary' ? 'primary' : 'default'"
          :class="
            action.tone === 'danger'
              ? '!border-[#fa8c16] !bg-[#fa8c16] !text-white hover:!border-[#ffa940] hover:!bg-[#ffa940] hover:!text-white'
              : ''
          "
          size="small"
          @click="onToolbarAction(action)"
        >
          <template v-if="action.icon" #icon>
            <IconifyIcon :icon="action.icon" />
          </template>
          {{ action.label
          }}{{ action.count !== undefined ? `(${action.count})` : '' }}
        </Button>
      </Space>
    </Card>

    <Card :bordered="false" title="订单列表">
      <div ref="orderTableWrapRef" class="order-table-drag-wrap">
        <Table
          :columns="columns"
          :data-source="list"
          :loading="loading"
          :pagination="pagination"
          :row-selection="{
            selectedRowKeys,
            onChange: onSelectionChange,
          }"
          :scroll="{ x: 2160 }"
          row-key="id"
          size="small"
          @change="onTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'actions'">
              <div class="flex flex-row flex-nowrap items-center gap-1">
                <Tooltip title="查看详情">
                  <Button
                    class="!flex !h-7 !w-7 !items-center !justify-center !p-0"
                    size="small"
                    type="primary"
                    @click="onViewDetail(record as OrderApi.Order)"
                  >
                    <IconifyIcon class="size-3.5" icon="lucide:eye" />
                  </Button>
                </Tooltip>
                <Tooltip title="日志">
                  <Button
                    class="!flex !h-7 !w-7 !items-center !justify-center !p-0"
                    size="small"
                    type="primary"
                    @click="onViewLogs(record as OrderApi.Order)"
                  >
                    <IconifyIcon class="size-3.5" icon="lucide:file-text" />
                  </Button>
                </Tooltip>
                <Tooltip
                  v-if="canViewFee(record as OrderApi.Order)"
                  title="手续费详情"
                >
                  <Button
                    class="!flex !h-7 !w-7 !items-center !justify-center !p-0"
                    size="small"
                    @click="onViewFee(record as OrderApi.Order)"
                  >
                    <IconifyIcon
                      class="size-3.5"
                      icon="lucide:badge-dollar-sign"
                    />
                  </Button>
                </Tooltip>
                <Tooltip
                  v-if="canRefund(record as OrderApi.Order)"
                  title="退款"
                >
                  <Button
                    class="!flex !h-7 !w-7 !items-center !justify-center !p-0"
                    danger
                    size="small"
                    type="primary"
                    @click="onRefund(record as OrderApi.Order)"
                  >
                    <IconifyIcon class="size-3.5" icon="lucide:undo-2" />
                  </Button>
                </Tooltip>
              </div>
            </template>
            <template v-else-if="column.key === 'fee'">
              <button
                v-if="canViewFee(record as OrderApi.Order)"
                class="cursor-pointer border-0 bg-transparent p-0 text-left text-[#1677ff] hover:underline"
                type="button"
                @click="onViewFee(record as OrderApi.Order)"
              >
                {{ (record as OrderApi.Order).fee || '-' }}
              </button>
              <span v-else>{{ (record as OrderApi.Order).fee || '-' }}</span>
            </template>
            <template v-else-if="column.key === 'sn'">
              {{ (record as OrderApi.Order).sn || '-' }}
            </template>
            <template v-else-if="column.key === 'merchantOrder'">
              <span class="break-all font-mono text-xs">
                {{ (record as OrderApi.Order).merchantOrder || '-' }}
              </span>
            </template>
            <template v-else-if="column.key === 'providerRef'">
              <span class="break-all font-mono text-xs">
                {{ (record as OrderApi.Order).providerRef || '-' }}
              </span>
            </template>
            <template v-else-if="column.key === 'siteB'">
              {{ (record as OrderApi.Order).siteB || '-' }}
            </template>
            <template v-else-if="column.key === 'channel'">
              <div>{{ (record as OrderApi.Order).channel || '-' }}</div>
              <div
                v-if="(record as OrderApi.Order).accountDisplay"
                class="text-muted-foreground break-all text-xs"
              >
                {{ (record as OrderApi.Order).accountDisplay }}
              </div>
            </template>
            <template v-else-if="column.key === 'accountName'">
              {{ (record as OrderApi.Order).accountName || '-' }}
            </template>
            <template v-else-if="column.key === 'settleAmount'">
              {{ (record as OrderApi.Order).settleAmount || '-' }}
              <span
                v-if="
                  (record as OrderApi.Order).settleRate > 0 &&
                  (record as OrderApi.Order).settleRate < 100
                "
                class="text-muted-foreground ml-1 text-xs"
              >
                {{ (record as OrderApi.Order).settleRate }}%
              </span>
            </template>
            <template v-else-if="column.key === 'merchantName'">
              {{ (record as OrderApi.Order).merchantName || '-' }}
            </template>
            <template v-else-if="column.key === 'status'">
              <Tag :color="STATUS_COLORS[(record as OrderApi.Order).status]">
                {{ STATUS_LABELS[(record as OrderApi.Order).status] }}
              </Tag>
            </template>
          </template>
        </Table>
      </div>
    </Card>

    <Modal
      v-model:open="detailModalOpen"
      :footer="null"
      destroy-on-close
      title="查看详情"
      width="1100px"
    >
      <div v-if="detail" class="space-y-4">
        <Card :bordered="false" class="bg-gray-50" size="small">
          <div class="mb-3 rounded bg-gray-100 px-3 py-2 font-mono text-sm">
            #{{ detail.orderNo }}
          </div>
          <div
            class="grid grid-cols-2 gap-x-4 gap-y-3 text-sm md:grid-cols-3 xl:grid-cols-6"
          >
            <div>
              <div class="text-gray-400">客户姓名</div>
              <div>{{ detail.customerName }}</div>
            </div>
            <div>
              <div class="text-gray-400">邮箱</div>
              <div class="break-all">{{ detail.email }}</div>
            </div>
            <div>
              <div class="text-gray-400">电话</div>
              <div>{{ detail.phone }}</div>
            </div>
            <div>
              <div class="text-gray-400">订单状态</div>
              <div>{{ detail.orderStatus || '-' }}</div>
            </div>
            <div class="xl:col-span-2">
              <div class="text-gray-400">返回信息</div>
              <div>{{ detail.returnMessage || '-' }}</div>
            </div>

            <div>
              <div class="text-gray-400">账单国家</div>
              <div>{{ detail.billCountry }}</div>
            </div>
            <div>
              <div class="text-gray-400">账单省/州</div>
              <div>{{ detail.billState }}</div>
            </div>
            <div>
              <div class="text-gray-400">账单城市</div>
              <div>{{ detail.billCity }}</div>
            </div>
            <div>
              <div class="text-gray-400">账单邮编</div>
              <div>{{ detail.billZip }}</div>
            </div>
            <div>
              <div class="text-gray-400">账单地址</div>
              <div>{{ detail.billAddress }}</div>
            </div>
            <div>
              <div class="text-gray-400">金额</div>
              <div>{{ detail.amountText }}</div>
            </div>
            <div>
              <div class="text-gray-400">结算金额</div>
              <div>{{ detail.settleAmount }}</div>
            </div>

            <div>
              <div class="text-gray-400">配送国家</div>
              <div>{{ detail.shipCountry }}</div>
            </div>
            <div>
              <div class="text-gray-400">配送省/州</div>
              <div>{{ detail.shipState }}</div>
            </div>
            <div>
              <div class="text-gray-400">配送城市</div>
              <div>{{ detail.shipCity }}</div>
            </div>
            <div>
              <div class="text-gray-400">配送邮编</div>
              <div>{{ detail.shipZip }}</div>
            </div>
            <div>
              <div class="text-gray-400">配送地址</div>
              <div>{{ detail.shipAddress }}</div>
            </div>
            <div>
              <div class="text-gray-400">IP</div>
              <div class="break-all">{{ detail.ip }}</div>
            </div>
          </div>
        </Card>

        <Card :bordered="false" size="small" title="支付记录">
          <Table
            :columns="paymentColumns"
            :data-source="detail.payments"
            :pagination="false"
            row-key="key"
            size="small"
          />
        </Card>

        <Card :bordered="false" size="small" title="商品信息">
          <Table
            :columns="goodsColumns"
            :data-source="detail.goods"
            :pagination="false"
            row-key="key"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'name'">
                <a
                  v-if="record.link"
                  :href="record.link"
                  class="text-blue-500"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {{ record.name }}
                </a>
                <span v-else>{{ record.name }}</span>
              </template>
            </template>
          </Table>
        </Card>
      </div>
    </Modal>

    <Modal
      v-model:open="logModalOpen"
      :footer="null"
      :title="logModalTitle"
      destroy-on-close
      width="900px"
    >
      <Table
        :columns="logColumns"
        :data-source="logList"
        :loading="logLoading"
        :pagination="{ pageSize: 10, showSizeChanger: true }"
        :scroll="{ x: 800 }"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'orderId'">
            <span class="break-all font-mono text-xs">
              {{ (record as OrderLogApi.OrderLog).orderId || '-' }}
            </span>
          </template>
          <template v-else-if="column.key === 'type'">
            {{
              LOG_TYPE_LABELS[(record as OrderLogApi.OrderLog).type] ||
              (record as OrderLogApi.OrderLog).type
            }}
          </template>
          <template v-else-if="column.key === 'remark'">
            <Tooltip :title="(record as OrderLogApi.OrderLog).remark">
              <span class="block max-w-[420px] truncate">
                {{ (record as OrderLogApi.OrderLog).remark }}
              </span>
            </Tooltip>
          </template>
        </template>
      </Table>
    </Modal>

    <Modal
      v-model:open="feeModalOpen"
      :footer="null"
      :title="feeModalTitle"
      destroy-on-close
      width="640px"
    >
      <div class="mb-3 flex items-center justify-between gap-2">
        <div class="text-sm text-gray-500">合计：{{ feeRow?.fee || '-' }}</div>
        <Button :loading="feeLoading" size="small" @click="onRefreshFee">
          刷新手续费
        </Button>
      </div>
      <Table
        :columns="[
          { title: '名称', dataIndex: 'name', key: 'name' },
          { title: '货币', dataIndex: 'currency', key: 'currency', width: 100 },
          {
            title: '金额(最小单位)',
            dataIndex: 'amount',
            key: 'amount',
            width: 140,
          },
          { title: '金额', key: 'amountText', width: 140 },
        ]"
        :data-source="feeRow?.feeDetails || []"
        :loading="feeLoading"
        :pagination="false"
        row-key="name"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'amountText'">
            {{
              formatFeeMinor(
                (record as OrderApi.FeeDetailItem).amount,
                (record as OrderApi.FeeDetailItem).currency ||
                  feeRow?.feeCurrency ||
                  '',
              )
            }}
          </template>
        </template>
      </Table>
      <div
        v-if="!feeLoading && !(feeRow?.feeDetails || []).length"
        class="py-6 text-center text-gray-400"
      >
        暂无分项明细（可点刷新重试）
      </div>
    </Modal>
  </Page>
</template>

<style scoped>
.trade-order-search :deep(.ant-form-item) {
  margin-bottom: 8px;
}

.order-table-drag-wrap :deep(.ant-table-content),
.order-table-drag-wrap :deep(.ant-table-body) {
  cursor: grab;
  user-select: none;
}

.order-table-drag-wrap :deep(.ant-table-content.is-drag-scrolling),
.order-table-drag-wrap :deep(.ant-table-body.is-drag-scrolling) {
  cursor: grabbing;
}
</style>
