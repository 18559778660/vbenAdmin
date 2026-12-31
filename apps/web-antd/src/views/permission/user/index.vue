<script lang="ts" setup>
import type { SystemUserApi } from '#/api/system/user';

import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  InputPassword,
  message,
  Modal,
  Select,
  Space,
  Table,
  Tag,
} from 'ant-design-vue';

import {
  createUser,
  deleteUser,
  getUserList,
  getUserRoleOptions,
  resetUserPassword,
  updateUser,
} from '#/api/system/user';

defineOptions({ name: 'PermissionUser' });

const loading = ref(false);
const saving = ref(false);
const users = ref<SystemUserApi.UserItem[]>([]);
const roleOptions = ref<SystemUserApi.RoleOption[]>([]);
const modalOpen = ref(false);
const passwordOpen = ref(false);
const editingId = ref<null | number>(null);
const passwordUserId = ref<null | number>(null);
const passwordUsername = ref('');
const createPasswordLocked = ref(true);
const resetPasswordLocked = ref(true);

const form = reactive({
  username: '',
  password: '',
  realName: '',
  roleCode: '',
  status: 1,
});

const passwordForm = reactive({
  password: '',
});

const statusOptions = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
];

const columns = [
  { title: '登录账号', dataIndex: 'username', key: 'username', width: 160 },
  { title: '显示名', dataIndex: 'realName', key: 'realName', width: 160 },
  { title: '角色', dataIndex: 'roleName', key: 'roleName', width: 140 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 240 },
];

const isEdit = computed(() => editingId.value !== null);
const roleSelectOptions = computed(() =>
  roleOptions.value.map((item) => ({
    label: item.name,
    value: item.code,
  })),
);

async function loadUsers() {
  loading.value = true;
  try {
    users.value = await getUserList();
  } finally {
    loading.value = false;
  }
}

async function loadRoleOptions() {
  roleOptions.value = await getUserRoleOptions();
}

function openCreate() {
  editingId.value = null;
  form.username = '';
  form.password = '';
  form.realName = '';
  form.roleCode = roleOptions.value[0]?.code ?? '';
  form.status = 1;
  createPasswordLocked.value = true;
  modalOpen.value = true;
}

function openEdit(row: SystemUserApi.UserItem) {
  if (row.locked) {
    message.warning('超级管理员不能修改');
    return;
  }
  editingId.value = row.id;
  form.username = row.username;
  form.password = '';
  form.realName = row.realName;
  form.roleCode = row.roleCode;
  form.status = row.status;
  modalOpen.value = true;
}

function openPassword(row: SystemUserApi.UserItem) {
  if (row.locked) {
    message.warning('超级管理员不能修改');
    return;
  }
  passwordUserId.value = row.id;
  passwordUsername.value = row.username;
  passwordForm.password = '';
  resetPasswordLocked.value = true;
  passwordOpen.value = true;
}

async function handleSaveUser() {
  if (!isEdit.value && !form.username.trim()) {
    message.warning('请填写登录账号');
    return;
  }
  if (!isEdit.value && !form.password) {
    message.warning('请填写密码');
    return;
  }
  if (!form.roleCode) {
    message.warning('请选择角色');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await updateUser(editingId.value, {
        realName: form.realName.trim(),
        roleCode: form.roleCode,
        status: form.status,
      });
      message.success('更新成功');
    } else {
      await createUser({
        username: form.username.trim(),
        password: form.password,
        realName: form.realName.trim(),
        roleCode: form.roleCode,
        status: form.status,
      });
      message.success('创建成功');
    }
    modalOpen.value = false;
    await loadUsers();
  } finally {
    saving.value = false;
  }
}

async function handleResetPassword() {
  if (!passwordUserId.value) {
    return;
  }
  if (!passwordForm.password) {
    message.warning('请填写新密码');
    return;
  }
  saving.value = true;
  try {
    await resetUserPassword(passwordUserId.value, passwordForm.password);
    message.success('密码已重置');
    passwordOpen.value = false;
  } finally {
    saving.value = false;
  }
}

function onEditClick(record: Record<string, any>) {
  openEdit(record as SystemUserApi.UserItem);
}

function onPasswordClick(record: Record<string, any>) {
  openPassword(record as SystemUserApi.UserItem);
}

function onDeleteClick(record: Record<string, any>) {
  handleDelete(record as SystemUserApi.UserItem);
}

function handleDelete(row: SystemUserApi.UserItem) {
  if (row.locked) {
    message.warning('超级管理员不能删除');
    return;
  }
  Modal.confirm({
    title: '确认删除',
    content: `确定删除账号「${row.username}」吗？`,
    okType: 'danger',
    async onOk() {
      await deleteUser(row.id);
      message.success('删除成功');
      await loadUsers();
    },
  });
}

onMounted(async () => {
  await Promise.all([loadUsers(), loadRoleOptions()]);
});
</script>

<template>
  <Page
    auto-content-height
    description="这里只维护后台员工账号。超级管理员固定不动。商户在商户管理创建，分配子账号在账号分配创建。"
  >
    <div class="bg-card rounded-lg p-4">
      <div class="mb-4 flex justify-end">
        <Button type="primary" @click="openCreate">新增用户</Button>
      </div>
      <Table
        :columns="columns"
        :data-source="users"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'roleName'">
            <Space>
              <span>{{ record.roleName || '-' }}</span>
              <Tag v-if="record.locked" color="processing">锁定</Tag>
            </Space>
          </template>
          <template v-else-if="column.key === 'status'">
            <Tag :color="record.status === 1 ? 'success' : 'default'">
              {{ record.status === 1 ? '启用' : '禁用' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <Space>
              <Button
                size="small"
                type="link"
                :disabled="record.locked"
                @click="onEditClick(record)"
              >
                编辑
              </Button>
              <Button
                size="small"
                type="link"
                :disabled="record.locked"
                @click="onPasswordClick(record)"
              >
                重置密码
              </Button>
              <Button
                danger
                size="small"
                type="link"
                :disabled="record.locked"
                @click="onDeleteClick(record)"
              >
                删除
              </Button>
            </Space>
          </template>
        </template>
      </Table>
    </div>

    <Modal
      v-model:open="modalOpen"
      :confirm-loading="saving"
      :title="isEdit ? '编辑用户' : '新增用户'"
      destroy-on-close
      @ok="handleSaveUser"
    >
      <Form
        autocomplete="off"
        class="mt-4"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <div
          class="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
        >
          <input tabindex="-1" type="text" autocomplete="username" />
          <input
            tabindex="-1"
            type="password"
            autocomplete="current-password"
          />
        </div>
        <FormItem label="登录账号" required>
          <Input
            v-model:value="form.username"
            :disabled="isEdit"
            autocomplete="off"
            name="staff-username"
            placeholder="字母、数字和中划线"
          />
        </FormItem>
        <FormItem v-if="!isEdit" label="密码" required>
          <InputPassword
            v-model:value="form.password"
            :readonly="createPasswordLocked"
            autocomplete="new-password"
            name="staff-create-password"
            placeholder="6 到 20 位"
            @focus="createPasswordLocked = false"
          />
        </FormItem>
        <FormItem label="显示名">
          <Input
            v-model:value="form.realName"
            autocomplete="off"
            name="staff-real-name"
            placeholder="可选，默认用登录账号"
          />
        </FormItem>
        <FormItem label="角色" required>
          <Select
            v-model:value="form.roleCode"
            :options="roleSelectOptions"
            placeholder="请选择角色"
          />
        </FormItem>
        <FormItem label="状态">
          <Select v-model:value="form.status" :options="statusOptions" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="passwordOpen"
      :confirm-loading="saving"
      :title="`重置密码 · ${passwordUsername}`"
      destroy-on-close
      @ok="handleResetPassword"
    >
      <Form
        autocomplete="off"
        class="mt-4"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <FormItem label="新密码" required>
          <InputPassword
            v-model:value="passwordForm.password"
            :readonly="resetPasswordLocked"
            autocomplete="new-password"
            name="staff-reset-password"
            placeholder="6 到 20 位"
            @focus="resetPasswordLocked = false"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
