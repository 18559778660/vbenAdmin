import { requestClient } from '#/api/request';

export namespace SystemUserApi {
  export interface UserItem {
    id: number;
    username: string;
    realName: string;
    roleCode: string;
    roleName: string;
    status: number;
    locked: boolean;
  }

  export interface RoleOption {
    code: string;
    name: string;
  }

  export interface CreatePayload {
    username: string;
    password: string;
    realName?: string;
    roleCode: string;
    status?: number;
  }

  export interface UpdatePayload {
    realName?: string;
    roleCode: string;
    status?: number;
  }
}

/** 后台员工列表 */
export async function getUserList() {
  return requestClient.get<SystemUserApi.UserItem[]>('/system/user/list');
}

/** 可分配给员工的角色 */
export async function getUserRoleOptions() {
  return requestClient.get<SystemUserApi.RoleOption[]>(
    '/system/user/role-options',
  );
}

/** 新增后台员工 */
export async function createUser(data: SystemUserApi.CreatePayload) {
  return requestClient.post('/system/user', data);
}

/** 更新后台员工 */
export async function updateUser(
  id: number,
  data: SystemUserApi.UpdatePayload,
) {
  return requestClient.put(`/system/user/${id}`, data);
}

/** 重置后台员工密码 */
export async function resetUserPassword(id: number, password: string) {
  return requestClient.put(`/system/user/${id}/password`, { password });
}

/** 删除后台员工 */
export async function deleteUser(id: number) {
  return requestClient.delete(`/system/user/${id}`);
}
