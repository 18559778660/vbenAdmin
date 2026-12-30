import { requestClient } from '#/api/request';

export namespace OrderApi {
  export type Status =
    | 'cancelled'
    | 'created'
    | 'failed'
    | 'paid'
    | 'pending'
    | 'refunded'
    | 'refunding';

  export interface FeeDetailItem {
    name: string;
    currency: string;
    /** 最小货币单位 */
    amount: number;
  }

  export interface Order {
    /** 支付中心单号 pc_…，业务主键；列表不单独展示 */
    id: string;
    /** 列表「ID」：数字自增序号 */
    sn: number;
    merchantId: number;
    merchantName: string;
    /** 列表「订单号」：商家/A站单号，不是 pc_ */
    merchantOrder: string;
    merchantSite: string;
    providerRef: string;
    siteBId: number;
    siteB: string;
    channel: string;
    channelAccountId: number;
    accountName: string;
    accountDisplay?: string;
    provider: string;
    amount: number;
    currency: string;
    siteAmount: string;
    tradeAmount: string;
    fee: string;
    feeAmount?: number;
    feeCurrency?: string;
    feeDetails?: FeeDetailItem[];
    usdDiff: string;
    settleRate: number;
    settleAmount: string;
    status: Status;
    held?: boolean;
    holdRate?: number;
    errorMessage?: string;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    customerIp?: string;
    billCountry?: string;
    billState?: string;
    billCity?: string;
    billZip?: string;
    billAddress?: string;
    shipCountry?: string;
    shipState?: string;
    shipCity?: string;
    shipZip?: string;
    shipAddress?: string;
    orderGoods?: string;
    createdAt: string;
    updatedAt: string;
  }

  export interface ListParams {
    merchantId?: number;
    email?: string;
    phone?: string;
    ip?: string;
    orderNo?: string;
    siteA?: string;
    status?: '' | Status;
    held?: '1' | '';
    payMethod?: string;
    accountId?: number;
    siteB?: string;
    createdFrom?: string;
    createdTo?: string;
    country?: string;
    currency?: string;
    minAmount?: string;
    maxAmount?: string;
    transactionNo?: string;
  }

  export interface Summary {
    totalCount: number;
    unpaidCount: number;
    failedCount: number;
    successCount: number;
    payRate: string;
    successRate: string;
    totalRate: string;
    amountUsd: string;
  }
}

/** 订单列表 */
export async function getOrderList(params?: OrderApi.ListParams) {
  return requestClient.get<OrderApi.Order[]>('/orders', { params });
}

/** 订单汇总栏 */
export async function getOrderSummary() {
  return requestClient.get<OrderApi.Summary>('/orders/summary');
}

/** 发起壳包全额退款 */
export async function refundOrder(id: string) {
  return requestClient.post<OrderApi.Order>(`/orders/${id}/refund`);
}

/** 补拉 / 刷新 Stripe 手续费 */
export async function syncOrderFee(id: string) {
  return requestClient.post<OrderApi.Order>(`/orders/${id}/sync-fee`);
}
