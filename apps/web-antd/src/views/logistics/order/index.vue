<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type { LogisticsOrder, LogisticsStatus } from './shared';

import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Upload,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  cancelLogisticsOrders,
  getChannelAccountList,
  getLogisticsOrderList,
  getMerchantOptions,
  importLogisticsOrders,
  resubmitLogisticsOrders,
} from '#/api';

import { IMPORT_TEMPLATE_NAME, IMPORT_TEMPLATE_URL } from './import-file';
import {
  LOGISTICS_CODE,
  QUERY_URL,
  STATUS_COLORS,
  STATUS_FILTER_OPTIONS,
  STATUS_LABELS,
} from './shared';

defineOptions({ name: 'LogisticsOrder' });

const { RangePicker } = DatePicker;

type DateRange = [Dayjs, Dayjs] | undefined;

function defaultImportRange(): [Dayjs, Dayjs] {
  return [dayjs().subtract(7, 'day').startOf('day'), dayjs().endOf('day')];
}

const searchForm = reactive({
  merchantId: undefined as number | undefined,
  orderNo: '',
  trackingNo: '',
  email: '',
  importRange: defaultImportRange() as DateRange,
  paidRange: undefined as DateRange,
  accountId: undefined as number | undefined,
  status: '' as '' | LogisticsStatus,
});

const loading = ref(false);
const selectedRowKeys = ref<number[]>([]);
const list = ref<LogisticsOrder[]>([]);
const merchantOptions = ref<{ label: string; value: number }[]>([]);
const accountOptions = ref<{ label: string; value: number }[]>([]);
const importOpen = ref(false);
const importSubmitting = ref(false);
const importMerchantId = ref<number | undefined>();
const importFile = ref<File | null>(null);
const importFileName = ref('');

const pagination = reactive({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (total: number) => `共 ${total} 条`,
});

const columns = [
  { title: '商家', dataIndex: 'merchant', key: 'merchant', width: 110 },
  { title: '订单号', dataIndex: 'orderNo', key: 'orderNo', width: 160 },
  { title: '收款账号', dataIndex: 'account', key: 'account', width: 260 },
  {
    title: '物流单号',
    dataIndex: 'trackingNo',
    key: 'trackingNo',
    width: 230,
  },
  { title: '状态', key: 'status', width: 110 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 220 },
  { title: '物流公司', dataIndex: 'carrier', key: 'carrier', width: 220 },
  { title: '添加时间', dataIndex: 'importedAt', key: 'importedAt', width: 170 },
];

const merchantFilterOptions = computed(() => [
  { label: '商户', value: undefined },
  ...merchantOptions.value,
]);

const accountFilterOptions = computed(() => [
  { label: '账号', value: undefined },
  ...accountOptions.value,
]);

function formatTime(value?: Dayjs) {
  return value ? value.format('YYYY-MM-DD HH:mm:ss') : undefined;
}

async function loadList() {
  loading.value = true;
  try {
    list.value =
      (await getLogisticsOrderList({
        merchantId: searchForm.merchantId,
        orderNo: searchForm.orderNo.trim() || undefined,
        trackingNo: searchForm.trackingNo.trim() || undefined,
        email: searchForm.email.trim() || undefined,
        accountId: searchForm.accountId,
        status: searchForm.status || undefined,
        createdFrom: formatTime(searchForm.importRange?.[0]),
        createdTo: formatTime(searchForm.importRange?.[1]),
        paidFrom: formatTime(searchForm.paidRange?.[0]),
        paidTo: formatTime(searchForm.paidRange?.[1]),
      })) || [];
    const visible = new Set(list.value.map((item) => item.id));
    selectedRowKeys.value = selectedRowKeys.value.filter((id) =>
      visible.has(id),
    );
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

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

function onSelectionChange(keys: (number | string)[]) {
  selectedRowKeys.value = keys.map(Number);
}

function handleSearch() {
  pagination.current = 1;
  void loadList();
}

function resetSearch() {
  searchForm.merchantId = undefined;
  searchForm.orderNo = '';
  searchForm.trackingNo = '';
  searchForm.email = '';
  searchForm.importRange = defaultImportRange();
  searchForm.paidRange = undefined;
  searchForm.accountId = undefined;
  searchForm.status = '';
  pagination.current = 1;
  void loadList();
}

function requireSelection() {
  if (selectedRowKeys.value.length === 0) {
    message.warning('请先勾选记录');
    return false;
  }
  return true;
}

async function onResubmit() {
  if (!requireSelection()) {
    return;
  }
  const result = await resubmitLogisticsOrders(selectedRowKeys.value);
  message.success(`已重新提交 ${result?.updated ?? 0} 条`);
  selectedRowKeys.value = [];
  await loadList();
}

async function onCancel() {
  if (!requireSelection()) {
    return;
  }
  const result = await cancelLogisticsOrders(selectedRowKeys.value);
  message.success(`已撤销 ${result?.updated ?? 0} 条`);
  selectedRowKeys.value = [];
  await loadList();
}

function onRefresh() {
  selectedRowKeys.value = [];
  void loadList();
}

function openImport() {
  importMerchantId.value = searchForm.merchantId;
  importFile.value = null;
  importFileName.value = '';
  importOpen.value = true;
}

function beforeImportUpload(file: File) {
  importFile.value = file;
  importFileName.value = file.name;
  return false;
}

function downloadImportTemplate() {
  const link = document.createElement('a');
  link.href = IMPORT_TEMPLATE_URL;
  link.download = IMPORT_TEMPLATE_NAME;
  link.click();
}

async function submitImport() {
  if (!importMerchantId.value) {
    message.warning('请选择商户');
    return;
  }
  if (!importFile.value) {
    message.warning('请上传单个文件');
    return;
  }
  importSubmitting.value = true;
  try {
    const result = await importLogisticsOrders(
      importMerchantId.value,
      importFile.value,
    );
    importOpen.value = false;
    const imported = result?.imported ?? 0;
    const matched = result?.matched ?? 0;
    message.success(
      matched === imported
        ? `已导入 ${imported} 条`
        : `已导入 ${imported} 条，其中 ${matched} 条匹配到支付订单`,
    );
    pagination.current = 1;
    await loadList();
  } catch {
    // 错误提示由请求拦截器统一处理
  } finally {
    importSubmitting.value = false;
  }
}

async function loadOptions() {
  try {
    const merchants = await getMerchantOptions();
    merchantOptions.value = (merchants || []).map((item) => ({
      label: item.account || item.name || `#${item.id}`,
      value: item.id,
    }));
  } catch {
    merchantOptions.value = [];
  }
  try {
    const accounts = await getChannelAccountList();
    accountOptions.value = (accounts || []).map((item) => ({
      label:
        (item.alias || '').trim() ||
        (item.accountNo || '').trim() ||
        `#${item.id}`,
      value: item.id,
    }));
  } catch {
    accountOptions.value = [];
  }
}

onMounted(() => {
  void loadOptions();
  void loadList();
});
</script>

<template>
  <Page auto-content-height description="物流管理">
    <Card class="mb-4" :bordered="false">
      <Form layout="vertical" class="w-full">
        <Row :gutter="16">
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="商户">
              <Select
                v-model:value="searchForm.merchantId"
                :options="merchantFilterOptions"
                allow-clear
                class="w-full"
                placeholder="商户"
                show-search
                option-filter-prop="label"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="订单号">
              <Input
                v-model:value="searchForm.orderNo"
                allow-clear
                placeholder="订单号"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="物流单号">
              <Input
                v-model:value="searchForm.trackingNo"
                allow-clear
                placeholder="物流单号"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="邮箱">
              <Input
                v-model:value="searchForm.email"
                allow-clear
                placeholder="邮箱"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="导入时间">
              <RangePicker
                v-model:value="searchForm.importRange"
                class="w-full"
                format="YYYY-MM-DD HH:mm:ss"
                show-time
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="支付时间">
              <RangePicker
                v-model:value="searchForm.paidRange"
                class="w-full"
                format="YYYY-MM-DD HH:mm:ss"
                show-time
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="账号">
              <Select
                v-model:value="searchForm.accountId"
                :options="accountFilterOptions"
                allow-clear
                class="w-full"
                placeholder="账号"
                show-search
                option-filter-prop="label"
              />
            </FormItem>
          </Col>
          <Col :xs="24" :sm="12" :xl="6">
            <FormItem label="状态">
              <Select
                v-model:value="searchForm.status"
                :options="STATUS_FILTER_OPTIONS"
                allow-clear
                class="w-full"
                placeholder="状态"
              />
            </FormItem>
          </Col>
        </Row>
        <FormItem class="!mb-3">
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

      <div class="text-foreground text-sm">
        查询地址：
        <a
          :href="QUERY_URL"
          class="text-primary"
          rel="noopener noreferrer"
          target="_blank"
        >
          {{ QUERY_URL }}
        </a>
        <span class="ml-3">物流编码：{{ LOGISTICS_CODE }}</span>
      </div>
    </Card>

    <Card :bordered="false">
      <div class="mb-4">
        <Space wrap>
          <Button type="primary" @click="onResubmit">
            <template #icon>
              <IconifyIcon icon="lucide:send" />
            </template>
            重新提交
          </Button>
          <Button type="primary" @click="openImport">
            <template #icon>
              <IconifyIcon icon="lucide:upload" />
            </template>
            导入
          </Button>
          <Button type="primary" @click="onCancel">
            <template #icon>
              <IconifyIcon icon="lucide:undo-2" />
            </template>
            撤消
          </Button>
          <Button @click="onRefresh">
            <template #icon>
              <IconifyIcon icon="lucide:refresh-cw" />
            </template>
            刷新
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
        }"
        :scroll="{ x: 1400 }"
        row-key="id"
        size="small"
        @change="onTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'account'">
            <template v-if="record.account">
              <div>{{ record.channel || '-' }}</div>
              <div class="text-muted-foreground break-all text-xs">
                {{ record.account }}
              </div>
            </template>
          </template>
          <template v-else-if="column.key === 'status'">
            <Tag :color="STATUS_COLORS[record.status as LogisticsStatus]">
              {{ STATUS_LABELS[record.status as LogisticsStatus] }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'carrier'">
            <a
              v-if="String(record.carrier || '').startsWith('http')"
              :href="record.carrier"
              class="text-primary"
              rel="noopener noreferrer"
              target="_blank"
            >
              {{ record.carrier }}
            </a>
            <span v-else>{{ record.carrier }}</span>
          </template>
        </template>
      </Table>
    </Card>

    <Modal
      v-model:open="importOpen"
      destroy-on-close
      title="导入"
      width="640px"
    >
      <Form layout="vertical">
        <FormItem label="商户" required>
          <Select
            v-model:value="importMerchantId"
            :options="merchantOptions"
            allow-clear
            class="w-full"
            placeholder="请选择商户"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="文件" required>
          <Upload
            :before-upload="beforeImportUpload"
            :max-count="1"
            :show-upload-list="false"
            accept=".csv,.xlsx,.txt"
          >
            <Button type="primary">上传单个文件</Button>
          </Upload>
          <div v-if="importFileName" class="text-muted-foreground mt-2 text-sm">
            已选择：{{ importFileName }}
          </div>
        </FormItem>
      </Form>
      <template #footer>
        <div class="flex w-full flex-col items-start gap-3">
          <Space>
            <Button
              type="primary"
              :loading="importSubmitting"
              @click="submitImport"
            >
              提交
            </Button>
            <Button @click="importOpen = false">关闭</Button>
          </Space>
          <div class="text-sm">
            点击
            <a
              class="text-primary"
              href="javascript:void(0)"
              @click="downloadImportTemplate"
            >
              下载模版
            </a>
          </div>
        </div>
      </template>
    </Modal>
  </Page>
</template>
