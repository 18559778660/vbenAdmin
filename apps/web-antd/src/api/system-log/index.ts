import { requestClient } from '#/api/request';

export namespace SystemLogApi {
  export type Action =
    | 'gateway_hop'
    | 'gateway_pay'
    | 'order_fee'
    | 'order_refund'
    | 'saas_setup'
    | 'saas_webhook'
    | 'shell_deploy'
    | 'shell_webhook';

  export interface SystemLog {
    id: number;
    siteBId: number;
    domain: string;
    action: Action | string;
    ok: boolean;
    target: string;
    request: string;
    response: string;
    message: string;
    createdBy: string;
    createdAt: string;
  }

  export interface ListParams {
    domain?: string;
    kind?: '' | 'gateway_pay' | 'order_fee' | 'order_refund' | 'update_code';
    action?: string;
    ok?: '0' | '1' | '';
    createdFrom?: string;
    createdTo?: string;
  }
}

export async function getSystemLogList(params?: SystemLogApi.ListParams) {
  return requestClient.get<SystemLogApi.SystemLog[]>('/system-logs', {
    params,
  });
}
