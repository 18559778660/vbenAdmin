import { requestClient } from '#/api/request';

export namespace SystemRoleApi {
  export interface RoleItem {
    id: number;
    code: string;
    name: string;
    remark: string;
    status: number;
    builtin: boolean;
    menuCount: number;
    userCount: number;
  }

  export interface RoleUser {
    id: number;
    username: string;
    realName: string;
    type: string;
    status: number;
  }

  export interface RoleDetail extends RoleItem {
    menuIds: number[];
    users: RoleUser[];
  }

  export interface RolePayload {
    code?: string;
    name: string;
    remark?: string;
    status?: number;
  }
}

/** 角色列表 */
export async function getRoleList() {
  return requestClient.get<SystemRoleApi.RoleItem[]>('/system/role/list');
}

/** 角色详情：菜单和绑定账号 */
export async function getRoleDetail(id: number) {
  return requestClient.get<SystemRoleApi.RoleDetail>(`/system/role/${id}`);
}

/** 新增角色 */
export async function createRole(data: SystemRoleApi.RolePayload) {
  return requestClient.post('/system/role', data);
}

/** 更新角色 */
export async function updateRole(id: number, data: SystemRoleApi.RolePayload) {
  return requestClient.put(`/system/role/${id}`, data);
}

/** 保存角色菜单 */
export async function saveRoleMenus(id: number, menuIds: number[]) {
  return requestClient.put(`/system/role/${id}/menus`, { menuIds });
}

/** 删除角色 */
export async function deleteRole(id: number) {
  return requestClient.delete(`/system/role/${id}`);
}
