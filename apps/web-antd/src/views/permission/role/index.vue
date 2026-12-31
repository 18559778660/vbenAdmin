<script lang="ts" setup>
import type { SystemMenuApi } from '#/api/system/menu';
import type { SystemRoleApi } from '#/api/system/role';

import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Drawer,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Tree,
} from 'ant-design-vue';

import { getMenuList } from '#/api/system/menu';
import {
  createRole,
  deleteRole,
  getRoleDetail,
  getRoleList,
  saveRoleMenus,
  updateRole,
} from '#/api/system/role';
import { useAuthStore } from '#/store';

defineOptions({ name: 'PermissionRole' });

const authStore = useAuthStore();

const loading = ref(false);
const saving = ref(false);
const roles = ref<SystemRoleApi.RoleItem[]>([]);
const menus = ref<SystemMenuApi.SystemMenu[]>([]);
const drawerOpen = ref(false);
const modalOpen = ref(false);
const editingId = ref<null | number>(null);
const currentRole = ref<null | SystemRoleApi.RoleDetail>(null);
const checkedMenuIds = ref<number[]>([]);

const form = reactive({
  code: '',
  name: '',
  remark: '',
  status: 1,
});

const statusOptions = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
];

const fixedRoles = [
  { code: 'super', name: '超级管理员', remark: '拥有全部权限' },
  { code: 'admin', name: '管理员', remark: '日常运营权限' },
  { code: 'merchant', name: '商户', remark: '商户后台账号' },
  { code: 'distribution', name: '分配子账号', remark: '可登录并查看通道账号' },
  { code: 'operator', name: '运营', remark: '运营岗位' },
  { code: 'customer_service', name: '客服', remark: '客服岗位' },
];

const columns = [
  { title: '角色名称', dataIndex: 'name', key: 'name', width: 180 },
  { title: '编码', dataIndex: 'code', key: 'code', width: 130 },
  { title: '已分配菜单', dataIndex: 'menuCount', key: 'menuCount', width: 110 },
  { title: '绑定账号', dataIndex: 'userCount', key: 'userCount', width: 100 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 80 },
  { title: '操作', key: 'action', width: 180 },
];

const userColumns = [
  { title: '登录账号', dataIndex: 'username', key: 'username' },
  { title: '显示名', dataIndex: 'realName', key: 'realName' },
  { title: '账号类型', dataIndex: 'type', key: 'type', width: 120 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
];

const menuTree = computed(() => toTreeNodes(menus.value));
const menusLocked = computed(() => currentRole.value?.code === 'super');
const isEdit = computed(() => editingId.value !== null);
const missingFixedRoles = computed(() => {
  const existing = new Set(roles.value.map((item) => item.code));
  return fixedRoles.filter((item) => !existing.has(item.code));
});
const canCreateRole = computed(() => missingFixedRoles.value.length > 0);
const codeOptions = computed(() =>
  missingFixedRoles.value.map((item) => ({
    label: item.code,
    value: item.code,
  })),
);
const nameOptions = computed(() =>
  missingFixedRoles.value.map((item) => ({
    label: item.name,
    value: item.name,
  })),
);

function toTreeNodes(nodes: SystemMenuApi.SystemMenu[]): any[] {
  return nodes.map((item) => ({
    title: item.title,
    key: item.id,
    children: item.children?.length ? toTreeNodes(item.children) : undefined,
  }));
}

function userTypeLabel(type: string) {
  if (type === 'merchant') return '商户';
  if (type === 'distribution') return '分配子账号';
  return '后台员工';
}

async function loadRoles() {
  loading.value = true;
  try {
    roles.value = await getRoleList();
  } finally {
    loading.value = false;
  }
}

async function loadMenus() {
  menus.value = await getMenuList();
}

function applyFixedRole(code: string) {
  const matched = fixedRoles.find((item) => item.code === code);
  form.code = matched?.code ?? '';
  form.name = matched?.name ?? '';
  form.remark = matched?.remark ?? '';
}

function onFixedCodeChange(code: string) {
  applyFixedRole(code);
}

function onFixedNameChange(name: string) {
  const matched = missingFixedRoles.value.find((item) => item.name === name);
  applyFixedRole(matched?.code ?? '');
}

function openCreate() {
  if (!canCreateRole.value) {
    message.info('固定角色都已存在');
    return;
  }
  editingId.value = null;
  applyFixedRole(missingFixedRoles.value[0]?.code ?? '');
  form.status = 1;
  modalOpen.value = true;
}

function openEdit(row: SystemRoleApi.RoleItem) {
  editingId.value = row.id;
  form.code = row.code;
  form.name = row.name;
  form.remark = row.remark;
  form.status = row.status;
  modalOpen.value = true;
}

async function openAssign(row: SystemRoleApi.RoleItem) {
  saving.value = true;
  try {
    const detail = await getRoleDetail(row.id);
    currentRole.value = detail;
    checkedMenuIds.value = [...(detail.menuIds ?? [])];
    drawerOpen.value = true;
  } finally {
    saving.value = false;
  }
}

async function handleSaveRole() {
  if (!form.code.trim() || !form.name.trim()) {
    message.warning('请选择固定角色');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await updateRole(editingId.value, {
        name: form.name.trim(),
        remark: form.remark.trim(),
        status: form.status,
      });
      message.success('更新成功');
    } else {
      await createRole({
        code: form.code.trim(),
        name: form.name.trim(),
        remark: form.remark.trim(),
        status: form.status,
      });
      message.success('创建成功');
    }
    modalOpen.value = false;
    await loadRoles();
  } finally {
    saving.value = false;
  }
}

async function handleSaveMenus() {
  if (!currentRole.value || menusLocked.value) {
    return;
  }
  saving.value = true;
  try {
    const detail = await saveRoleMenus(
      currentRole.value.id,
      checkedMenuIds.value,
    );
    currentRole.value = detail;
    checkedMenuIds.value = [...(detail.menuIds ?? [])];
    message.success('菜单分配已保存');
    await loadRoles();
    await authStore.reloadAccess();
  } finally {
    saving.value = false;
  }
}

function onAssignClick(record: Record<string, any>) {
  openAssign(record as SystemRoleApi.RoleItem);
}

function onEditClick(record: Record<string, any>) {
  openEdit(record as SystemRoleApi.RoleItem);
}

function onDeleteClick(record: Record<string, any>) {
  handleDelete(record as SystemRoleApi.RoleItem);
}

function handleDelete(row: SystemRoleApi.RoleItem) {
  Modal.confirm({
    title: '确认删除',
    content: `确定删除角色「${row.name}」吗？`,
    okType: 'danger',
    async onOk() {
      await deleteRole(row.id);
      message.success('删除成功');
      await loadRoles();
    },
  });
}

function onCheckedMenus(keys: any) {
  const list = Array.isArray(keys) ? keys : keys?.checked;
  checkedMenuIds.value = (list ?? []).map(Number);
}

onMounted(async () => {
  await Promise.all([loadRoles(), loadMenus()]);
});
</script>

<template>
  <Page
    auto-content-height
    description="角色是固定的。这里查看每个角色分到了哪些菜单、绑定了哪些登录账号。商户和分配子账号创建时会自动挂上对应角色。"
  >
    <div class="bg-card rounded-lg p-4">
      <div v-if="canCreateRole" class="mb-4 flex justify-end">
        <Button type="primary" @click="openCreate">新增角色</Button>
      </div>
      <Table
        :columns="columns"
        :data-source="roles"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <Space>
              <span>{{ record.name }}</span>
              <Tag v-if="record.builtin" color="processing">内置</Tag>
            </Space>
          </template>
          <template v-else-if="column.key === 'status'">
            <Tag :color="record.status === 1 ? 'success' : 'default'">
              {{ record.status === 1 ? '启用' : '禁用' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <Space>
              <Button size="small" type="link" @click="onAssignClick(record)">
                查看分配
              </Button>
              <Button size="small" type="link" @click="onEditClick(record)">
                编辑
              </Button>
              <Button
                v-if="!record.builtin"
                danger
                size="small"
                type="link"
                @click="onDeleteClick(record)"
              >
                删除
              </Button>
            </Space>
          </template>
        </template>
      </Table>
    </div>

    <Drawer
      v-model:open="drawerOpen"
      :title="currentRole ? `${currentRole.name} · 分配情况` : '分配情况'"
      width="720"
      destroy-on-close
    >
      <div v-if="currentRole" class="flex flex-col gap-5">
        <div class="text-sm text-gray-500">
          编码
          {{
            currentRole.code
          }}。勾选菜单后保存，这个角色下的账号重新登录或刷新后生效。
        </div>
        <div>
          <div class="mb-2 font-medium">
            绑定账号（{{ currentRole.users.length }}）
          </div>
          <Table
            :columns="userColumns"
            :data-source="currentRole.users"
            :pagination="false"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'type'">
                {{ userTypeLabel(record.type) }}
              </template>
              <template v-else-if="column.key === 'status'">
                <Tag :color="record.status === 1 ? 'success' : 'default'">
                  {{ record.status === 1 ? '启用' : '禁用' }}
                </Tag>
              </template>
            </template>
          </Table>
        </div>
        <div>
          <div class="mb-2 font-medium">已分配菜单</div>
          <div v-if="menusLocked" class="mb-2 text-xs text-gray-400">
            超级管理员默认拥有全部菜单。
          </div>
          <Tree
            checkable
            check-strictly
            default-expand-all
            :checked-keys="checkedMenuIds"
            :disabled="menusLocked"
            :tree-data="menuTree"
            @check="onCheckedMenus"
          />
        </div>
        <div v-if="!menusLocked" class="flex justify-end">
          <Button type="primary" :loading="saving" @click="handleSaveMenus">
            保存菜单分配
          </Button>
        </div>
      </div>
    </Drawer>

    <Modal
      v-model:open="modalOpen"
      :confirm-loading="saving"
      :title="isEdit ? '编辑角色' : '新增角色'"
      destroy-on-close
      @ok="handleSaveRole"
    >
      <Form class="mt-4" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <FormItem label="角色编码" required>
          <Select
            v-if="!isEdit"
            v-model:value="form.code"
            :options="codeOptions"
            placeholder="请选择角色编码"
            @change="(value) => onFixedCodeChange(String(value ?? ''))"
          />
          <Input v-else v-model:value="form.code" disabled />
        </FormItem>
        <FormItem label="角色名称" required>
          <Select
            v-if="!isEdit"
            v-model:value="form.name"
            :options="nameOptions"
            placeholder="请选择角色名称"
            @change="(value) => onFixedNameChange(String(value ?? ''))"
          />
          <Input v-else v-model:value="form.name" disabled />
        </FormItem>
        <FormItem label="说明">
          <Input v-model:value="form.remark" placeholder="可选" />
        </FormItem>
        <FormItem label="状态">
          <Select v-model:value="form.status" :options="statusOptions" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
