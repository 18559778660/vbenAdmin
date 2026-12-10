<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type { SystemLogApi } from '#/api/system-log';

import { h, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
} from 'ant-design-vue';

import { getSystemLogList } from '#/api/system-log';

import {
  ACTION_LABELS,
  ACTION_OPTIONS,
  KIND_OPTIONS,
  RESULT_OPTIONS,
} from './shared';

defineOptions({ name: 'SiteSystemLog' });

const { RangePicker } = DatePicker;

const loading = ref(false);
const list = ref<SystemLogApi.SystemLog[]>([]);
const searchForm = reactive({
  domain: '',
  kind: '' as '' | 'gateway_pay' | 'update_code',
  action: '' as string,
  ok: '' as '0' | '1' | '',
  createdRange: undefined as [Dayjs, Dayjs] | undefined,
});

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '操作', key: 'actions', width: 80 },
  { title: '时间', dataIndex: 'createdAt', key: 'createdAt', width: 170 },
  { title: '域名', dataIndex: 'domain', key: 'domain', width: 180 },
  { title: '动作', key: 'action', width: 130 },
  { title: '结果', key: 'ok', width: 80 },
  {
    title: '地址',
    dataIndex: 'target',
    key: 'target',
    width: 280,
    ellipsis: true,
  },
  { title: '摘要', dataIndex: 'message', key: 'message', ellipsis: true },
  { title: '操作人', dataIndex: 'createdBy', key: 'createdBy', width: 100 },
];

async function loadList() {
  loading.value = true;
  try {
    const params: SystemLogApi.ListParams = {};
    if (searchForm.domain.trim()) {
      params.domain = searchForm.domain.trim();
    }
    if (searchForm.kind) {
      params.kind = searchForm.kind;
    }
    if (searchForm.action) {
      params.action = searchForm.action;
    }
    if (searchForm.ok) {
      params.ok = searchForm.ok;
    }
    if (searchForm.createdRange?.[0] && searchForm.createdRange[1]) {
      params.createdFrom = searchForm.createdRange[0].format(
        'YYYY-MM-DD HH:mm:ss',
      );
      params.createdTo = searchForm.createdRange[1].format(
        'YYYY-MM-DD HH:mm:ss',
      );
    }
    list.value = await getSystemLogList(params);
  } catch {
    list.value = [];
    message.error('加载系统日志失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  void loadList();
}

function resetSearch() {
  searchForm.domain = '';
  searchForm.kind = '';
  searchForm.action = '';
  searchForm.ok = '';
  searchForm.createdRange = undefined;
  void loadList();
}

function onViewDetail(row: SystemLogApi.SystemLog) {
  const text = [
    `动作：${ACTION_LABELS[row.action] || row.action}`,
    `结果：${row.ok ? '成功' : '失败'}`,
    `地址：${row.target || '-'}`,
    `摘要：${row.message || '-'}`,
    '',
    '请求：',
    row.request || '-',
    '',
    '响应：',
    row.response || '-',
  ].join('\n');
  Modal.info({
    title: `请求日志 #${row.id}`,
    width: 800,
    content: h(
      'pre',
      {
        class:
          'max-h-[480px] overflow-auto whitespace-pre-wrap break-all text-xs',
      },
      text,
    ),
  });
}

onMounted(() => {
  void loadList();
});
</script>

<template>
  <Page
    auto-content-height
    description="记「更新代码」和支付建单（含转 B 站 hop），私钥已脱敏，保留 14 天"
  >
    <Card class="mb-4" :bordered="false">
      <Form layout="inline" class="gap-y-3">
        <FormItem label="类型">
          <Select
            v-model:value="searchForm.kind"
            :options="KIND_OPTIONS"
            allow-clear
            class="!w-32"
            placeholder="类型"
          />
        </FormItem>
        <FormItem label="域名">
          <Input
            v-model:value="searchForm.domain"
            allow-clear
            class="!w-48"
            placeholder="域名"
          />
        </FormItem>
        <FormItem label="动作">
          <Select
            v-model:value="searchForm.action"
            :options="ACTION_OPTIONS"
            allow-clear
            class="!w-40"
            placeholder="动作"
          />
        </FormItem>
        <FormItem label="结果">
          <Select
            v-model:value="searchForm.ok"
            :options="RESULT_OPTIONS"
            allow-clear
            class="!w-28"
            placeholder="结果"
          />
        </FormItem>
        <FormItem label="时间">
          <RangePicker
            v-model:value="searchForm.createdRange"
            class="w-72"
            format="YYYY-MM-DD HH:mm:ss"
            show-time
          />
        </FormItem>
        <FormItem>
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
      <Table
        :columns="columns"
        :data-source="list"
        :loading="loading"
        :pagination="{ pageSize: 20, showSizeChanger: true }"
        :scroll="{ x: 1400 }"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'actions'">
            <Tooltip title="查看请求/响应">
              <Button
                class="!flex !h-7 !w-7 !items-center !justify-center !p-0"
                size="small"
                type="primary"
                @click="onViewDetail(record as SystemLogApi.SystemLog)"
              >
                <IconifyIcon class="size-3.5" icon="lucide:info" />
              </Button>
            </Tooltip>
          </template>
          <template v-else-if="column.key === 'action'">
            {{
              ACTION_LABELS[(record as SystemLogApi.SystemLog).action] ||
              (record as SystemLogApi.SystemLog).action
            }}
          </template>
          <template v-else-if="column.key === 'ok'">
            <Tag
              :color="
                (record as SystemLogApi.SystemLog).ok ? 'success' : 'error'
              "
            >
              {{ (record as SystemLogApi.SystemLog).ok ? '成功' : '失败' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'target'">
            <span class="break-all font-mono text-xs">
              {{ (record as SystemLogApi.SystemLog).target || '-' }}
            </span>
          </template>
          <template v-else-if="column.key === 'message'">
            <Tooltip :title="(record as SystemLogApi.SystemLog).message">
              <span class="block max-w-[360px] truncate">
                {{ (record as SystemLogApi.SystemLog).message }}
              </span>
            </Tooltip>
          </template>
        </template>
      </Table>
    </Card>
  </Page>
</template>
