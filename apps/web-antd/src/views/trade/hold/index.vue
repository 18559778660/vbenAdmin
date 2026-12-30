<script lang="ts" setup>
import type { OrderApi } from '#/api';

import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Form,
  FormItem,
  Input,
  message,
  Select,
  Space,
  Table,
  Tag,
} from 'ant-design-vue';

import { getMerchantOptions, getOrderList } from '#/api';

import { STATUS_COLORS, STATUS_LABELS } from '../order/shared';

defineOptions({ name: 'TradeHoldList' });

const loading = ref(false);
const searchForm = reactive({
  merchantId: undefined as number | undefined,
  orderNo: '',
});
const merchantOptions = ref<{ label: string; value: number }[]>([]);
const list = ref<OrderApi.Order[]>([]);

const columns = [
  { title: 'ID', dataIndex: 'sn', key: 'sn', width: 80 },
  { title: '商户', dataIndex: 'merchantName', key: 'merchantName', width: 140 },
  {
    title: '订单号',
    dataIndex: 'merchantOrder',
    key: 'merchantOrder',
    width: 220,
  },
  {
    title: '下单站点',
    dataIndex: 'merchantSite',
    key: 'merchantSite',
    width: 180,
  },
  { title: '网站金额', dataIndex: 'siteAmount', key: 'siteAmount', width: 110 },
  { title: '扣单值', dataIndex: 'holdRate', key: 'holdRate', width: 90 },
  { title: '交易状态', key: 'status', width: 140 },
  { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 170 },
];

async function loadMerchants() {
  const rows = await getMerchantOptions();
  merchantOptions.value = rows.map((item) => {
    const name = item.name || item.account || `#${item.id}`;
    const label =
      item.account && item.name && item.account !== item.name
        ? `${item.name} (${item.account})`
        : name;
    return { label, value: item.id };
  });
}

async function loadList() {
  loading.value = true;
  try {
    const params: OrderApi.ListParams = { held: '1' };
    if (searchForm.merchantId) {
      params.merchantId = searchForm.merchantId;
    }
    if (searchForm.orderNo.trim()) {
      params.orderNo = searchForm.orderNo.trim();
    }
    list.value = await getOrderList(params);
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  void loadList();
}

function resetSearch() {
  searchForm.merchantId = undefined;
  searchForm.orderNo = '';
  void loadList();
}

onMounted(() => {
  void Promise.all([loadMerchants(), loadList()]).catch(() => {
    message.error('加载扣单列表失败');
  });
});
</script>

<template>
  <Page auto-content-height>
    <Card class="mb-4" :bordered="false">
      <Form layout="inline" class="gap-y-3">
        <FormItem label="商户">
          <Select
            v-model:value="searchForm.merchantId"
            :dropdown-match-select-width="false"
            :dropdown-style="{ minWidth: '280px' }"
            :options="merchantOptions"
            allow-clear
            class="min-w-[220px]"
            option-filter-prop="label"
            placeholder="请选择商户"
            show-search
          />
        </FormItem>
        <FormItem label="订单号">
          <Input
            v-model:value="searchForm.orderNo"
            allow-clear
            class="w-56"
            placeholder="订单号"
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

    <Card :bordered="false" title="扣单列表">
      <Table
        :columns="columns"
        :data-source="list"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <Space :size="4">
              <Tag :color="STATUS_COLORS[(record as OrderApi.Order).status]">
                {{ STATUS_LABELS[(record as OrderApi.Order).status] }}
              </Tag>
              <Tag color="orange">扣单</Tag>
            </Space>
          </template>
        </template>
      </Table>
    </Card>
  </Page>
</template>
