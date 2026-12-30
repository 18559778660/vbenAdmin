import { requestClient } from '#/api/request';

export namespace EmailApi {
  export interface Server {
    id: number;
    name: string;
    host: string;
    port: number;
    encryption: 'none' | 'ssl' | 'tls';
    username: string;
    password: string;
    fromName: string;
    fromEmail: string;
    enabled: boolean;
    dailyLimit: number;
    sentToday: number;
    lastRecipient: string;
    updatedAt: string;
  }

  export interface ServerSave {
    name: string;
    host: string;
    port: number;
    encryption: string;
    username: string;
    password: string;
    fromName: string;
    fromEmail: string;
    enabled: boolean;
    dailyLimit: number;
  }

  export interface Template {
    id: number;
    name: string;
    code: string;
    subject: string;
    content: string;
    enabled: boolean;
    updatedAt: string;
  }

  export interface Record {
    id: number;
    merchant: string;
    orderNo: string;
    to: string;
    template: string;
    subject: string;
    serverName: string;
    status: 'failed' | 'success';
    errorMessage?: string;
    sentAt: string;
  }

  export interface RecordQuery {
    merchant?: string;
    orderNo?: string;
    email?: string;
    status?: string;
  }
}

export async function getEmailServerList() {
  return requestClient.get<EmailApi.Server[]>('/email/servers');
}

export async function createEmailServer(data: EmailApi.ServerSave) {
  return requestClient.post<EmailApi.Server>('/email/servers', data);
}

export async function updateEmailServer(id: number, data: EmailApi.ServerSave) {
  return requestClient.put<EmailApi.Server>(`/email/servers/${id}`, data);
}

export async function setEmailServerEnabled(id: number, enabled: boolean) {
  return requestClient.put<EmailApi.Server>(`/email/servers/${id}/status`, {
    enabled,
  });
}

export async function deleteEmailServer(id: number) {
  return requestClient.delete(`/email/servers/${id}`);
}

export async function sendEmailServerTest(id: number, to: string) {
  return requestClient.post(`/email/servers/${id}/test`, { to });
}

export async function getEmailTemplateList() {
  return requestClient.get<EmailApi.Template[]>('/email/templates');
}

export async function createEmailTemplate(data: {
  code: string;
  content: string;
  enabled: boolean;
  name: string;
  subject: string;
}) {
  return requestClient.post<EmailApi.Template>('/email/templates', data);
}

export async function updateEmailTemplate(
  id: number,
  data: {
    content: string;
    enabled: boolean;
    name: string;
    subject: string;
  },
) {
  return requestClient.put<EmailApi.Template>(`/email/templates/${id}`, data);
}

export async function setEmailTemplateEnabled(id: number, enabled: boolean) {
  return requestClient.put<EmailApi.Template>(`/email/templates/${id}/status`, {
    enabled,
  });
}

export async function deleteEmailTemplate(id: number) {
  return requestClient.delete(`/email/templates/${id}`);
}

export async function getEmailRecordList(params?: EmailApi.RecordQuery) {
  return requestClient.get<EmailApi.Record[]>('/email/records', { params });
}
