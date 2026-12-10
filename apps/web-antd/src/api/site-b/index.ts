import { requestClient } from '#/api/request';

export namespace SiteBApi {
  export interface SiteB {
    id: number;
    domain: string;
    channel: string;
    channelEnabled: boolean;
    platformId: number;
    platform: string;
    platformName: string;
    framework: string;
    status: boolean;
    isFtp: boolean;
    host: string;
    account: string;
    password: string;
    linkAddress: string;
    runDirectory: string;
    setupToken: string;
    codeUpdated: boolean;
    codeUpdatedAt: string;
    codeUpdatedBy: string;
    remark: string;
    createdBy: string;
    createdAt: string;
    updatedBy: string;
    updatedAt: string;
  }

  export interface ListParams {
    id?: number;
    domain?: string;
    remark?: string;
    status?: '0' | '1' | '';
    platformId?: number;
  }

  export interface CreatePayload {
    domain: string;
    platformId: number;
    framework?: string;
    isFtp?: boolean;
    host?: string;
    account?: string;
    password?: string;
    runDirectory?: string;
    setupToken?: string;
  }

  export interface UpdatePayload {
    host?: string;
    account?: string;
    password?: string;
    setupToken?: string;
  }

  export interface Gateway {
    accountBound: boolean;
    accountEnabled: boolean;
    channelName: string;
    gatewayUrl: string;
    id: number;
    paymentMode: 'checkout' | 'embedded' | 'local';
    remark: string;
    status: boolean;
  }

  export interface UpdateCodeResult {
    id: number;
    domain: string;
    ok: boolean;
    deploy: string;
    webhook: string;
    message: string;
  }
}

/** B 站列表 */
export async function getSiteBList(params?: SiteBApi.ListParams) {
  return requestClient.get<SiteBApi.SiteB[]>('/site-bs', { params });
}

/** 新增 B 站 */
export async function createSiteB(data: SiteBApi.CreatePayload) {
  return requestClient.post<SiteBApi.SiteB>('/site-bs', data);
}

/** 编辑 B 站 FTP 信息 */
export async function updateSiteB(id: number, data: SiteBApi.UpdatePayload) {
  return requestClient.put<SiteBApi.SiteB>(`/site-bs/${id}`, data);
}

/** 更新 B 站状态 */
export async function setSiteBStatus(id: number, status: boolean) {
  return requestClient.put<SiteBApi.SiteB>(`/site-bs/${id}/status`, { status });
}

/** B 站网关列表 */
export async function getSiteBGateways(id: number) {
  return requestClient.get<SiteBApi.Gateway[]>(`/site-bs/${id}/gateways`);
}

/** 批量运行壳包部署并创建 Stripe webhook */
export async function updateSiteBCode(ids: number[]) {
  return requestClient.post<SiteBApi.UpdateCodeResult[]>(
    '/site-bs/update-code',
    { ids },
  );
}
