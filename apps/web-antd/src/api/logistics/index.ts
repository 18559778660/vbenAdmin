import { requestClient } from '#/api/request';

export namespace LogisticsApi {
  export type Status = 'cancelled' | 'failed' | 'pending' | 'success';

  export interface Order {
    id: number;
    merchantId: number;
    merchant: string;
    serialNo: string;
    orderNo: string;
    accountId: number;
    account: string;
    channel: string;
    trackingNo: string;
    status: Status;
    email: string;
    carrier: string;
    carrierCode: string;
    paymentOrderId: string;
    importedAt: string;
    paidAt: string;
  }

  export interface ListParams {
    merchantId?: number;
    orderNo?: string;
    trackingNo?: string;
    email?: string;
    accountId?: number;
    status?: string;
    createdFrom?: string;
    createdTo?: string;
    paidFrom?: string;
    paidTo?: string;
  }

  export interface ImportResult {
    imported: number;
    matched: number;
  }
}

export async function getLogisticsOrderList(params?: LogisticsApi.ListParams) {
  return requestClient.get<LogisticsApi.Order[]>('/logistics-orders', {
    params,
  });
}

export async function importLogisticsOrders(merchantId: number, file: File) {
  const formData = new FormData();
  formData.append('merchantId', String(merchantId));
  formData.append('file', file, file.name);
  return requestClient.post<LogisticsApi.ImportResult>(
    '/logistics-orders/import',
    formData,
    {
      headers: {
        'Content-Type': undefined,
      },
    },
  );
}

export async function resubmitLogisticsOrders(ids: number[]) {
  return requestClient.post<{ updated: number }>('/logistics-orders/resubmit', {
    ids,
  });
}

export async function cancelLogisticsOrders(ids: number[]) {
  return requestClient.post<{ updated: number }>('/logistics-orders/cancel', {
    ids,
  });
}
