<script lang="ts" setup>
import type { SelectValue } from 'ant-design-vue/es/select';

import type { SiteBGatewayRow } from './shared';

import type { SiteBApi } from '#/api';

import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Form,
  FormItem,
  Input,
  InputPassword,
  message,
  Modal,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
} from 'ant-design-vue';

import {
  createSiteB,
  getChannelPlatformOptions,
  getSiteBGateways,
  getSiteBList,
  setSiteBStatus,
  updateSiteB,
  updateSiteBCode,
} from '#/api';

import {
  accountStatusClass,
  accountStatusText,
  channelText,
  DEFAULT_RUN_DIRECTORY,
  domainHref,
  EMPTY_LINK_ADDRESS,
  formatLinkHost,
  FRAMEWORK_OPTIONS,
  FTP_OPTIONS,
  ftpLabel,
  hasLinkAddressData,
  PAYMENT_MODE_COLORS,
  PAYMENT_MODE_LABELS,
  runDirectoryLogHref,
  STATUS_FILTER_OPTIONS,
} from './shared';

defineOptions({ name: 'SiteBList' });

const searchForm = reactive({
  id: undefined as number | undefined,
  domain: '',
  remark: '',
  status: '' as '0' | '1' | '',
  platformId: undefined as number | undefined,
});

const createForm = reactive({
  domain: '',
  platformId: undefined as number | undefined,
  framework: undefined as string | undefined,
  isFtp: 1 as 0 | 1,
  host: '',
  account: '',
  password: '',
  runDirectory: DEFAULT_RUN_DIRECTORY,
  setupToken: '',
});

const loading = ref(false);
const saving = ref(false);
const updatingCode = ref(false);
const selectedRowKeys = ref<number[]>([]);
const list = ref<SiteBApi.SiteB[]>([]);

const pagination = reactive({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (total: number) => `共 ${total} 条`,
});

function onTableChange(pag: { current?: number; pageSize?: number }) {
  if (pag.pageSize && pag.pageSize !== pagination.pageSize) {
    pagination.pageSize = pag.pageSize;
    pagination.current = 1;
    return;
  }
  if (pag.current) {
    pagination.current = pag.current;
  }
}
const platformOptions = ref<{ code: string; label: string; value: number }[]>(
  [],
);

const platformFilterOptions = computed(() => [
  { label: '全部', value: undefined },
  ...platformOptions.value,
]);

const createOpen = ref(false);
const editOpen = ref(false);
const gatewayOpen = ref(false);
const gatewayLoading = ref(false);
const gatewayList = ref<SiteBGatewayRow[]>([]);
const editingId = ref<null | number>(null);
const viewingDomain = ref('');

const editForm = reactive({
  platformName: '',
  framework: '',
  isFtp: true,
  host: '',
  account: '',
  password: '',
  setupToken: '',
});

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
    key: 'id',
    width: 70,
    fixed: 'left' as const,
  },
  {
    title: '操作',
    key: 'actions',
    width: 100,
    fixed: 'left' as const,
  },
  { title: '域名', dataIndex: 'domain', key: 'domain', width: 150 },
  { title: '通道', key: 'channel', width: 120 },
  { title: '通道平台', dataIndex: 'platform', key: 'platform', width: 100 },
  { title: '框架', dataIndex: 'framework', key: 'framework', width: 80 },
  { title: '状态', key: 'status', width: 80 },
  {
    title: '链接地址',
    dataIndex: 'linkAddress',
    key: 'linkAddress',
    minWidth: 200,
  },
  { title: '运行目录', key: 'runDirectory', width: 110 },
  { title: '代码更新', key: 'codeUpdated', width: 150 },
  { title: '备注', dataIndex: 'remark', key: 'remark', width: 220 },
  { title: '更新', key: 'updated', width: 170 },
  { title: '创建', key: 'created', width: 170 },
];

const gatewayColumns = [
  {
    title: '通道名称',
    dataIndex: 'channelName',
    key: 'channelName',
    width: 140,
  },
  { title: '状态', key: 'status', width: 90 },
  { title: '账号状态', key: 'accountStatus', width: 160 },
  { title: '支付模式', key: 'paymentMode', width: 110 },
  { title: '备注', dataIndex: 'remark', key: 'remark', width: 120 },
  { title: '网关', key: 'gateway', width: 90 },
];

async function loadGatewayList(siteId: number) {
  gatewayLoading.value = true;
  try {
    gatewayList.value = await getSiteBGateways(siteId);
  } catch {
    gatewayList.value = [];
  } finally {
    gatewayLoading.value = false;
  }
}

async function loadPlatformOptions() {
  try {
    const rows = await getChannelPlatformOptions();
    platformOptions.value = rows.map((row) => ({
      label: row.label,
      value: row.id,
      code: row.code,
    }));
  } catch {
    platformOptions.value = [];
  }
}

function isStripePlatform(platformId?: number) {
  if (!platformId) {
    return false;
  }
  const platform = platformOptions.value.find(
    (item) => item.value === platformId,
  );
  return platform?.code === 'stripe';
}

function syncRunDirectoryByPlatform(platformId?: number) {
  createForm.runDirectory = isStripePlatform(platformId)
    ? ''
    : DEFAULT_RUN_DIRECTORY;
}

function onCreatePlatformChange(value: SelectValue) {
  syncRunDirectoryByPlatform(typeof value === 'number' ? value : undefined);
}

async function loadList() {
  loading.value = true;
  try {
    list.value = await getSiteBList({
      id: searchForm.id,
      domain: searchForm.domain.trim() || undefined,
      remark: searchForm.remark.trim() || undefined,
      status: searchForm.status || undefined,
      platformId: searchForm.platformId,
    });
  } finally {
    loading.value = false;
  }
}

async function handleSearch() {
  await loadList();
}

function resetSearch() {
  searchForm.id = undefined;
  searchForm.domain = '';
  searchForm.remark = '';
  searchForm.status = '';
  searchForm.platformId = undefined;
  void loadList();
}

function resetCreateForm() {
  createForm.domain = '';
  createForm.platformId = platformOptions.value[0]?.value;
  createForm.framework = '其他';
  createForm.isFtp = 1;
  createForm.host = '';
  createForm.account = '';
  createForm.password = '';
  createForm.setupToken = '';
  syncRunDirectoryByPlatform(createForm.platformId);
}

function openCreate() {
  resetCreateForm();
  createOpen.value = true;
}

function validateCreateForm() {
  if (!createForm.domain.trim()) {
    message.warning('请输入域名');
    return false;
  }
  if (!createForm.platformId) {
    message.warning('请选择通道平台');
    return false;
  }
  if (createForm.framework === 'saas' && !createForm.setupToken.trim()) {
    message.warning('saas 请填写接入凭证');
    return false;
  }
  return true;
}

async function handleCreateSave() {
  if (!validateCreateForm()) return;
  const platformId = createForm.platformId;
  if (!platformId) return;
  saving.value = true;
  try {
    await createSiteB({
      domain: createForm.domain.trim(),
      platformId,
      framework: createForm.framework,
      isFtp: createForm.isFtp === 1,
      host: createForm.host.trim(),
      account: createForm.account.trim(),
      password: createForm.password,
      runDirectory: isStripePlatform(platformId)
        ? createForm.runDirectory.trim()
        : createForm.runDirectory.trim() || DEFAULT_RUN_DIRECTORY,
      setupToken: createForm.setupToken.trim(),
    });
    createOpen.value = false;
    message.success('已新增');
    await loadList();
  } catch {
    // 错误提示由 request 拦截器处理
  } finally {
    saving.value = false;
  }
}

async function onToggleStatus(
  row: SiteBApi.SiteB,
  checked: boolean | number | string,
) {
  const status = Boolean(checked);
  loading.value = true;
  try {
    const updated = await setSiteBStatus(row.id, status);
    Object.assign(row, updated);
  } catch {
    // 错误提示由 request 拦截器处理
  } finally {
    loading.value = false;
  }
}

function onSelectionChange(keys: (number | string)[]) {
  selectedRowKeys.value = keys.map(Number);
}

function isCodeUpdated(row: SiteBApi.SiteB) {
  return Boolean(row.codeUpdated);
}

function onUpdateCode() {
  if (selectedRowKeys.value.length === 0) {
    message.warning('请先勾选要更新代码的记录');
    return;
  }
  const selected = list.value.filter((row) =>
    selectedRowKeys.value.includes(row.id),
  );
  const pending = selected.filter((row) => !isCodeUpdated(row));
  if (pending.length === 0) {
    message.warning('勾选的站点已更新过代码，不能重复操作');
    return;
  }
  const names =
    pending
      .map((row) => row.domain)
      .filter(Boolean)
      .join('、') || `${pending.length} 个站点`;
  Modal.confirm({
    title: '确认更新代码',
    content: `将对 ${names} 执行部署并创建 Stripe webhook。壳包成功后锁定；saas 仅在 webhook 创建成功后锁定（配置可重复覆盖）。确定继续？`,
    okText: '确定更新',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      await runUpdateCode(pending.map((row) => row.id));
    },
  });
}

async function runUpdateCode(ids: number[]) {
  updatingCode.value = true;
  try {
    const results = await updateSiteBCode(ids);
    const failed = results.filter((item) => !item.ok);
    if (failed.length === 0) {
      message.success(`已更新 ${results.length} 个站点`);
    } else {
      const first = failed[0];
      message.warning(
        `${results.length - failed.length} 个成功，${failed.length} 个失败：${first?.domain ?? ''} ${first?.message ?? ''}`.trim(),
      );
    }
    selectedRowKeys.value = [];
    await loadList();
  } catch {
    // 错误提示由 request 拦截器处理
  } finally {
    updatingCode.value = false;
  }
}

function runDirectoryHref(row: SiteBApi.SiteB) {
  return runDirectoryLogHref(row.domain, row.runDirectory);
}

function openGatewayList(row: SiteBApi.SiteB) {
  viewingDomain.value = row.domain;
  gatewayOpen.value = true;
  void loadGatewayList(row.id);
}

async function copyGatewayUrl(url: string) {
  await navigator.clipboard.writeText(url);
  message.success('已复制网关地址');
}

function openEdit(row: SiteBApi.SiteB) {
  editingId.value = row.id;
  editForm.platformName = row.platformName || row.platform;
  editForm.framework = row.framework;
  editForm.isFtp = row.isFtp;
  editForm.host = row.host;
  editForm.account = row.account;
  editForm.password = row.password;
  editForm.setupToken = row.setupToken || '';
  editOpen.value = true;
}

async function handleEditSave() {
  if (!editingId.value) return;
  saving.value = true;
  try {
    await updateSiteB(editingId.value, {
      host: editForm.host.trim(),
      account: editForm.account.trim(),
      password: editForm.password,
      setupToken: editForm.setupToken.trim(),
    });
    editOpen.value = false;
    message.success('已保存');
    await loadList();
  } catch {
    // 错误提示由 request 拦截器处理
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  await loadPlatformOptions();
  resetCreateForm();
  await loadList();
});
</script>

<template>
  <Page auto-content-height description="B站管理">
    <Card class="mb-4" :bordered="false">
      <Form layout="inline" class="w-full gap-y-3">
        <FormItem label="ID">
          <Input
            v-model:value="searchForm.id"
            allow-clear
            class="!w-28"
            placeholder="ID"
            type="number"
          />
        </FormItem>
        <FormItem label="域名">
          <Input
            v-model:value="searchForm.domain"
            allow-clear
            class="!w-40"
            placeholder="域名"
          />
        </FormItem>
        <FormItem label="备注">
          <Input
            v-model:value="searchForm.remark"
            allow-clear
            class="!w-36"
            placeholder="备注"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="searchForm.status"
            :options="STATUS_FILTER_OPTIONS"
            allow-clear
            class="!w-28"
            placeholder="状态"
          />
        </FormItem>
        <FormItem label="通道平台">
          <Select
            v-model:value="searchForm.platformId"
            :options="platformFilterOptions"
            allow-clear
            class="!w-32"
            placeholder="通道平台"
          />
        </FormItem>
        <FormItem class="ml-auto">
          <Space>
            <Button type="primary" @click="handleSearch">
              <template #icon>
                <IconifyIcon icon="lucide:search" />
              </template>
              搜索
            </Button>
            <Button @click="resetSearch">
              <template #icon>
                <IconifyIcon icon="lucide:rotate-ccw" />
              </template>
              重置
            </Button>
          </Space>
        </FormItem>
      </Form>
    </Card>

    <Card :bordered="false">
      <div class="mb-4">
        <Space wrap>
          <Button type="primary" @click="openCreate">
            <template #icon>
              <IconifyIcon icon="lucide:plus" />
            </template>
            新增
          </Button>
          <Button type="primary" :loading="updatingCode" @click="onUpdateCode">
            <template #icon>
              <IconifyIcon icon="lucide:upload" />
            </template>
            更新代码
          </Button>
        </Space>
      </div>

      <Table
        :columns="columns"
        :data-source="list"
        :loading="loading"
        :pagination="pagination"
        :row-selection="{
          selectedRowKeys,
          onChange: onSelectionChange,
          getCheckboxProps: (record: SiteBApi.SiteB) => ({
            disabled: isCodeUpdated(record),
          }),
        }"
        :scroll="{ x: 'max-content' }"
        row-key="id"
        size="small"
        @change="onTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'actions'">
            <Space :size="0">
              <Tooltip title="网关列表">
                <Button
                  size="small"
                  type="link"
                  @click="openGatewayList(record as SiteBApi.SiteB)"
                >
                  <IconifyIcon class="size-4" icon="lucide:eye" />
                </Button>
              </Tooltip>
              <Tooltip title="编辑">
                <Button
                  size="small"
                  type="link"
                  @click="openEdit(record as SiteBApi.SiteB)"
                >
                  <IconifyIcon class="size-4" icon="lucide:pencil" />
                </Button>
              </Tooltip>
            </Space>
          </template>
          <template v-else-if="column.key === 'domain'">
            <a
              v-if="domainHref((record as SiteBApi.SiteB).domain)"
              :href="domainHref((record as SiteBApi.SiteB).domain)"
              class="text-primary whitespace-nowrap"
              rel="noopener noreferrer"
              target="_blank"
            >
              {{ (record as SiteBApi.SiteB).domain }}
            </a>
            <span v-else>{{ (record as SiteBApi.SiteB).domain }}</span>
          </template>
          <template v-else-if="column.key === 'channel'">
            {{ channelText(record as SiteBApi.SiteB) }}
          </template>
          <template v-else-if="column.key === 'status'">
            <Switch
              :checked="record.status"
              size="small"
              @change="
                (checked) => onToggleStatus(record as SiteBApi.SiteB, checked)
              "
            />
          </template>
          <template v-else-if="column.key === 'linkAddress'">
            <template v-if="!hasLinkAddressData(record as SiteBApi.SiteB)">
              <span class="whitespace-nowrap">{{ EMPTY_LINK_ADDRESS }}</span>
            </template>
            <div v-else class="leading-5">
              <div class="whitespace-nowrap">
                {{ formatLinkHost((record as SiteBApi.SiteB).host) }}
              </div>
              <div class="break-all">
                {{ (record as SiteBApi.SiteB).account }}
              </div>
              <div class="break-all">
                {{ (record as SiteBApi.SiteB).password }}
              </div>
            </div>
          </template>
          <template v-else-if="column.key === 'codeUpdated'">
            <template v-if="isCodeUpdated(record as SiteBApi.SiteB)">
              <Tag color="success">已更新</Tag>
              <div class="text-muted-foreground mt-1 text-xs">
                {{ (record as SiteBApi.SiteB).codeUpdatedBy }}
              </div>
              <div class="text-muted-foreground text-xs">
                {{ (record as SiteBApi.SiteB).codeUpdatedAt }}
              </div>
            </template>
            <Tag v-else>未更新</Tag>
          </template>
          <template v-else-if="column.key === 'runDirectory'">
            <a
              v-if="runDirectoryHref(record as SiteBApi.SiteB)"
              :href="runDirectoryHref(record as SiteBApi.SiteB)"
              class="text-primary whitespace-nowrap"
              rel="noopener noreferrer"
              target="_blank"
            >
              {{ (record as SiteBApi.SiteB).runDirectory }}
            </a>
            <span v-else>{{ (record as SiteBApi.SiteB).runDirectory }}</span>
          </template>
          <template v-else-if="column.key === 'updated'">
            <div>{{ record.updatedBy }}</div>
            <div class="text-muted-foreground text-xs">
              {{ record.updatedAt }}
            </div>
          </template>
          <template v-else-if="column.key === 'created'">
            <div>{{ record.createdBy }}</div>
            <div class="text-muted-foreground text-xs">
              {{ record.createdAt }}
            </div>
          </template>
        </template>
      </Table>
    </Card>

    <Modal
      v-model:open="createOpen"
      :footer="null"
      destroy-on-close
      title="新增"
      width="520px"
    >
      <Form layout="vertical" autocomplete="off" class="pt-2">
        <input
          aria-hidden="true"
          autocomplete="username"
          class="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
          tabindex="-1"
          type="text"
        />
        <input
          aria-hidden="true"
          autocomplete="current-password"
          class="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
          tabindex="-1"
          type="password"
        />
        <FormItem label="域名" required>
          <Input v-model:value="createForm.domain" placeholder="请输入域名" />
          <div class="text-muted-foreground mt-1 text-xs">
            必填，只填域名，如 www.baidu.com，不要带 http://、路径或参数
          </div>
        </FormItem>
        <FormItem label="通道平台" required>
          <Select
            v-model:value="createForm.platformId"
            :options="platformOptions"
            placeholder="请选择一项"
            @change="onCreatePlatformChange"
          />
        </FormItem>
        <FormItem label="框架">
          <Select
            v-model:value="createForm.framework"
            :options="FRAMEWORK_OPTIONS"
            placeholder="请选择一项"
          />
        </FormItem>
        <FormItem
          v-if="createForm.framework === 'saas'"
          label="接入凭证"
          required
        >
          <InputPassword
            v-model:value="createForm.setupToken"
            autocomplete="new-password"
            placeholder="X-Topwin-Setup-Token"
          />
          <div class="text-muted-foreground mt-1 text-xs">
            saas 提供的管理凭证
          </div>
        </FormItem>
        <FormItem label="是否是FTP">
          <Select
            v-model:value="createForm.isFtp"
            :options="FTP_OPTIONS"
            placeholder="请选择一项"
          />
        </FormItem>
        <FormItem label="主机">
          <Input v-model:value="createForm.host" placeholder="请输入主机" />
          <div class="text-muted-foreground mt-1 text-xs">非必填，建议填写</div>
        </FormItem>
        <FormItem label="账号">
          <Input
            v-model:value="createForm.account"
            autocomplete="off"
            name="ftp-account"
            placeholder="请输入账号"
          />
          <div class="text-muted-foreground mt-1 text-xs">非必填，建议填写</div>
        </FormItem>
        <FormItem label="密码">
          <InputPassword
            v-model:value="createForm.password"
            autocomplete="new-password"
            name="ftp-password"
            placeholder="请输入密码"
          />
          <div class="text-muted-foreground mt-1 text-xs">非必填，建议填写</div>
        </FormItem>
        <FormItem label="运行目录">
          <Input
            v-model:value="createForm.runDirectory"
            placeholder="请输入运行目录"
          />
          <div class="text-muted-foreground mt-1 text-xs">
            stripe 留空时随机从单词库目录中选取，其他通道默认填 deal
          </div>
        </FormItem>
        <FormItem>
          <Space>
            <Button :loading="saving" type="primary" @click="handleCreateSave">
              提交
            </Button>
            <Button @click="createOpen = false">关闭</Button>
          </Space>
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="editOpen"
      :footer="null"
      destroy-on-close
      title="编辑"
      width="520px"
    >
      <Form layout="vertical" autocomplete="off" class="pt-2">
        <input
          aria-hidden="true"
          autocomplete="username"
          class="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
          tabindex="-1"
          type="text"
        />
        <input
          aria-hidden="true"
          autocomplete="current-password"
          class="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
          tabindex="-1"
          type="password"
        />
        <FormItem label="通道平台">
          <div>{{ editForm.platformName }}</div>
        </FormItem>
        <FormItem label="框架">
          <div>{{ editForm.framework }}</div>
        </FormItem>
        <FormItem v-if="editForm.framework === 'saas'" label="接入凭证">
          <InputPassword
            v-model:value="editForm.setupToken"
            autocomplete="new-password"
            placeholder="X-Topwin-Setup-Token"
          />
        </FormItem>
        <FormItem label="是否是FTP">
          <div>{{ ftpLabel(editForm.isFtp) }}</div>
        </FormItem>
        <FormItem label="主机">
          <Input v-model:value="editForm.host" placeholder="请输入主机" />
          <div class="text-muted-foreground mt-1 text-xs">非必填，建议填写</div>
        </FormItem>
        <FormItem label="账号">
          <Input
            v-model:value="editForm.account"
            autocomplete="off"
            name="ftp-account"
            placeholder="请输入账号"
          />
          <div class="text-muted-foreground mt-1 text-xs">非必填，建议填写</div>
        </FormItem>
        <FormItem label="密码">
          <InputPassword
            v-model:value="editForm.password"
            autocomplete="new-password"
            name="ftp-password"
            placeholder="请输入密码"
          />
          <div class="text-muted-foreground mt-1 text-xs">非必填，建议填写</div>
        </FormItem>
        <FormItem>
          <Space>
            <Button :loading="saving" type="primary" @click="handleEditSave">
              提交
            </Button>
            <Button type="link" @click="editOpen = false">返回</Button>
          </Space>
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="gatewayOpen"
      :footer="null"
      destroy-on-close
      title="网关列表"
      width="860px"
    >
      <div
        v-if="viewingDomain"
        class="mb-4 flex items-center justify-between rounded bg-green-50 px-4 py-2 text-green-700"
      >
        <span>{{ viewingDomain }}</span>
      </div>

      <Table
        :columns="gatewayColumns"
        :data-source="gatewayList"
        :loading="gatewayLoading"
        :pagination="false"
        :scroll="{ x: 720 }"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <Tag :color="record.status ? 'green' : 'default'">
              {{ record.status ? '启用' : '禁用' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'accountStatus'">
            <span :class="accountStatusClass(record as SiteBGatewayRow)">
              {{ accountStatusText(record as SiteBGatewayRow) }}
            </span>
          </template>
          <template v-else-if="column.key === 'paymentMode'">
            <span
              :class="
                PAYMENT_MODE_COLORS[(record as SiteBGatewayRow).paymentMode]
              "
            >
              {{ PAYMENT_MODE_LABELS[(record as SiteBGatewayRow).paymentMode] }}
            </span>
          </template>
          <template v-else-if="column.key === 'gateway'">
            <Tooltip v-if="record.gatewayUrl" :title="record.gatewayUrl">
              <Button
                class="px-0"
                size="small"
                type="link"
                @click="copyGatewayUrl(record.gatewayUrl)"
              >
                网关
              </Button>
            </Tooltip>
            <span v-else class="text-muted-foreground">-</span>
          </template>
        </template>
      </Table>
    </Modal>
  </Page>
</template>
