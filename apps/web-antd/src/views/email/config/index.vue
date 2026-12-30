<script lang="ts" setup>
import type { EmailApi } from '#/api';

import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from 'ant-design-vue';

import {
  createEmailServer,
  deleteEmailServer,
  getEmailRecordList,
  getEmailServerList,
  sendEmailServerTest,
  setEmailServerEnabled,
  updateEmailServer,
} from '#/api';

defineOptions({ name: 'EmailConfig' });

const encryptionOptions = [
  { label: 'SSL', value: 'ssl' },
  { label: 'TLS', value: 'tls' },
  { label: '无', value: 'none' },
];

const encryptionLabels: Record<EmailApi.Server['encryption'], string> = {
  ssl: 'SSL',
  tls: 'TLS',
  none: '无',
};

const loading = ref(false);
const lastReplyTo = ref('');
const list = ref<EmailApi.Server[]>([]);

const enabledCount = computed(
  () => list.value.filter((item) => item.enabled).length,
);

const columns = [
  { title: '名称', dataIndex: 'name', key: 'name', width: 140 },
  { title: '服务器', dataIndex: 'host', key: 'host', width: 280 },
  { title: '账户', dataIndex: 'username', key: 'username', width: 240 },
  { title: '状态', dataIndex: 'enabled', key: 'enabled', width: 90 },
  { title: '加密方式', dataIndex: 'encryption', key: 'encryption', width: 90 },
  { title: '端口', dataIndex: 'port', key: 'port', width: 80 },
  {
    title: '当天发送次数',
    dataIndex: 'sentToday',
    key: 'sentToday',
    width: 120,
  },
  {
    title: '每日最大发送次数',
    dataIndex: 'dailyLimit',
    key: 'dailyLimit',
    width: 150,
  },
  {
    title: '上次收件人',
    dataIndex: 'lastRecipient',
    key: 'lastRecipient',
    width: 200,
  },
  { title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 180 },
  { title: '操作', key: 'actions', width: 220 },
];

const editOpen = ref(false);
const editingId = ref<number>();
const editForm = reactive({
  name: '',
  host: '',
  port: 465,
  encryption: 'ssl' as EmailApi.Server['encryption'],
  username: '',
  password: '',
  fromName: '',
  fromEmail: '',
  enabled: true,
  dailyLimit: 8000,
});

async function loadPage() {
  loading.value = true;
  try {
    const [servers, records] = await Promise.all([
      getEmailServerList(),
      getEmailRecordList({ status: 'success' }),
    ]);
    list.value = servers || [];
    lastReplyTo.value = records?.[0]?.to || '';
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  editForm.name = '';
  editForm.host = '';
  editForm.port = 465;
  editForm.encryption = 'ssl';
  editForm.username = '';
  editForm.password = '';
  editForm.fromName = '';
  editForm.fromEmail = '';
  editForm.enabled = true;
  editForm.dailyLimit = 8000;
}

function openCreate() {
  editingId.value = undefined;
  resetForm();
  editOpen.value = true;
}

function openEdit(row: EmailApi.Server) {
  editingId.value = row.id;
  editForm.name = row.name;
  editForm.host = row.host;
  editForm.port = row.port;
  editForm.encryption = row.encryption;
  editForm.username = row.username;
  editForm.password = row.password;
  editForm.fromName = row.fromName;
  editForm.fromEmail = row.fromEmail;
  editForm.enabled = row.enabled;
  editForm.dailyLimit = row.dailyLimit;
  editOpen.value = true;
}

async function saveServer() {
  const host = editForm.host.trim();
  const username = editForm.username.trim();
  const fromEmail = editForm.fromEmail.trim() || username;
  if (!host || !username || !fromEmail) {
    message.warning('请填写 SMTP 主机、账户和发件人邮箱');
    return;
  }
  const payload = {
    name: editForm.name.trim() || username,
    host,
    port: editForm.port,
    encryption: editForm.encryption,
    username,
    password: editForm.password,
    fromName: editForm.fromName.trim(),
    fromEmail,
    enabled: editForm.enabled,
    dailyLimit: editForm.dailyLimit,
  };
  const serverId = editingId.value;
  await (serverId
    ? updateEmailServer(serverId, payload)
    : createEmailServer(payload));
  editOpen.value = false;
  message.success('服务器已保存');
  await loadPage();
}

async function toggleEnabled(row: EmailApi.Server, checked: boolean) {
  await setEmailServerEnabled(row.id, checked);
  row.enabled = checked;
  message.success(checked ? '已启用' : '已停用');
}

function removeServer(row: EmailApi.Server) {
  Modal.confirm({
    title: '删除发信服务器',
    content: `确认删除 ${row.username || row.host}？`,
    async onOk() {
      await deleteEmailServer(row.id);
      message.success('已删除');
      await loadPage();
    },
  });
}

const testOpen = ref(false);
const testingServer = ref<EmailApi.Server>();
const testTo = ref('');
const testing = ref(false);

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function openTest(row: EmailApi.Server) {
  testingServer.value = row;
  testTo.value = '';
  testOpen.value = true;
}

async function sendTest() {
  const to = testTo.value.trim();
  const server = testingServer.value;
  if (!server) {
    return;
  }
  if (!to) {
    message.warning('请填写收件人邮箱');
    return;
  }
  if (!isEmail(to)) {
    message.warning('收件人邮箱格式不正确');
    return;
  }
  testing.value = true;
  try {
    await sendEmailServerTest(server.id, to);
    testOpen.value = false;
    message.success(`已用「${server.username}」向 ${to} 发送测试邮件`);
    await loadPage();
  } finally {
    testing.value = false;
  }
}

onMounted(() => {
  void loadPage();
});
</script>

<template>
  <Page title="邮件配置">
    <Card :bordered="false" class="mb-4">
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <span class="text-muted-foreground text-sm">回复邮箱</span>
        <span
          class="bg-primary/10 text-primary rounded-md px-3 py-1 text-sm font-medium"
        >
          {{ lastReplyTo || '暂无' }}
        </span>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="text-muted-foreground text-sm">
          发信时从已启用的服务器中随机选一台。当前启用
          {{ enabledCount }} 台，共 {{ list.length }} 台。
        </div>
        <Button type="primary" @click="openCreate">
          <template #icon>
            <IconifyIcon icon="lucide:plus" />
          </template>
          新增服务器
        </Button>
      </div>
    </Card>

    <Card :bordered="false">
      <Table
        :columns="columns"
        :data-source="list"
        :loading="loading"
        :pagination="false"
        :scroll="{ x: 1740 }"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'encryption'">
            <Tag>
              {{
                encryptionLabels[(record as EmailApi.Server).encryption] ||
                (record as EmailApi.Server).encryption
              }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'enabled'">
            <Switch
              :checked="(record as EmailApi.Server).enabled"
              @change="
                (checked) => toggleEnabled(record as EmailApi.Server, !!checked)
              "
            />
          </template>
          <template v-else-if="column.key === 'lastRecipient'">
            {{ (record as EmailApi.Server).lastRecipient || '-' }}
          </template>
          <template v-else-if="column.key === 'actions'">
            <Space>
              <Button
                size="small"
                type="link"
                @click="openEdit(record as EmailApi.Server)"
              >
                编辑
              </Button>
              <Button
                size="small"
                type="link"
                @click="openTest(record as EmailApi.Server)"
              >
                发送测试
              </Button>
              <Button
                size="small"
                type="link"
                danger
                @click="removeServer(record as EmailApi.Server)"
              >
                删除
              </Button>
            </Space>
          </template>
        </template>
      </Table>
    </Card>

    <Modal
      v-model:open="editOpen"
      :title="editingId ? '编辑发信服务器' : '新增发信服务器'"
      width="640px"
      @ok="saveServer"
    >
      <Form :label-col="{ style: { width: '130px' } }" layout="horizontal">
        <FormItem label="名称">
          <Input v-model:value="editForm.name" placeholder="便于识别，可空" />
        </FormItem>
        <FormItem label="SMTP 主机" required>
          <Input
            v-model:value="editForm.host"
            placeholder="例如 ssl://smtpdm-ap-southeast-1.aliyun.com"
          />
        </FormItem>
        <FormItem label="端口">
          <InputNumber v-model:value="editForm.port" :min="1" class="!w-40" />
        </FormItem>
        <FormItem label="加密方式">
          <Select
            v-model:value="editForm.encryption"
            :options="encryptionOptions"
            class="!w-40"
          />
        </FormItem>
        <FormItem label="账户" required>
          <Input v-model:value="editForm.username" placeholder="SMTP 账户" />
        </FormItem>
        <FormItem label="密码">
          <Input.Password
            v-model:value="editForm.password"
            placeholder="SMTP 密码"
          />
        </FormItem>
        <FormItem label="发件人名称">
          <Input v-model:value="editForm.fromName" />
        </FormItem>
        <FormItem label="发件人邮箱" required>
          <Input
            v-model:value="editForm.fromEmail"
            placeholder="留空则使用账户"
          />
        </FormItem>
        <FormItem label="每日最大发送次数">
          <InputNumber
            v-model:value="editForm.dailyLimit"
            :min="0"
            class="!w-40"
          />
        </FormItem>
        <FormItem label="启用">
          <Switch v-model:checked="editForm.enabled" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="testOpen"
      title="发送测试邮件"
      ok-text="发送"
      :confirm-loading="testing"
      width="520px"
      @ok="sendTest"
    >
      <Form :label-col="{ style: { width: '110px' } }" layout="horizontal">
        <FormItem label="发信服务器">
          <Input :value="testingServer?.username" disabled />
        </FormItem>
        <FormItem label="发件人邮箱">
          <Input :value="testingServer?.fromEmail" disabled />
        </FormItem>
        <FormItem label="收件人邮箱" required>
          <Input v-model:value="testTo" placeholder="填写要接收测试信的邮箱" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
