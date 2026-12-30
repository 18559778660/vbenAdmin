<script lang="ts" setup>
import type { EmailApi } from '#/api';

import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Form,
  FormItem,
  Input,
  Select,
  Space,
  Table,
  Tag,
} from 'ant-design-vue';

import { getEmailRecordList } from '#/api';

defineOptions({ name: 'EmailRecord' });

const searchForm = reactive({
  merchant: '',
  orderNo: '',
  email: '',
  status: '' as '' | EmailApi.Record['status'],
});

const loading = ref(false);
const list = ref<EmailApi.Record[]>([]);

const columns = [
  { title: '商户', dataIndex: 'merchant', key: 'merchant', width: 120 },
  { title: '订单号', dataIndex: 'orderNo', key: 'orderNo', width: 220 },
  { title: '收件人', dataIndex: 'to', key: 'to', width: 200 },
  { title: '模板', dataIndex: 'template', key: 'template', width: 140 },
  { title: '标题', dataIndex: 'subject', key: 'subject' },
  { title: '服务器', dataIndex: 'serverName', key: 'serverName', width: 140 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '发送时间', dataIndex: 'sentAt', key: 'sentAt', width: 180 },
];

async function loadList() {
  loading.value = true;
  try {
    list.value =
      (await getEmailRecordList({
        merchant: searchForm.merchant.trim() || undefined,
        orderNo: searchForm.orderNo.trim() || undefined,
        email: searchForm.email.trim() || undefined,
        status: searchForm.status || undefined,
      })) || [];
  } finally {
    loading.value = false;
  }
}

function resetSearch() {
  searchForm.merchant = '';
  searchForm.orderNo = '';
  searchForm.email = '';
  searchForm.status = '';
  void loadList();
}

onMounted(() => {
  void loadList();
});
</script>

<template>
  <Page title="发送记录">
    <Card :bordered="false" class="mb-4">
      <Form layout="inline">
        <FormItem label="商户">
          <Input
            v-model:value="searchForm.merchant"
            allow-clear
            class="!w-36"
            placeholder="商户"
          />
        </FormItem>
        <FormItem label="订单号">
          <Input
            v-model:value="searchForm.orderNo"
            allow-clear
            class="!w-52"
            placeholder="订单号"
          />
        </FormItem>
        <FormItem label="收件人">
          <Input
            v-model:value="searchForm.email"
            allow-clear
            class="!w-52"
            placeholder="邮箱"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="searchForm.status"
            :options="[
              { label: '全部', value: '' },
              { label: '成功', value: 'success' },
              { label: '失败', value: 'failed' },
            ]"
            class="!w-28"
          />
        </FormItem>
        <FormItem>
          <Space>
            <Button type="primary" @click="loadList">查询</Button>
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
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <Tag
              :color="
                (record as EmailApi.Record).status === 'success'
                  ? 'success'
                  : 'error'
              "
            >
              {{
                (record as EmailApi.Record).status === 'success'
                  ? '成功'
                  : '失败'
              }}
            </Tag>
          </template>
        </template>
      </Table>
    </Card>
  </Page>
</template>
