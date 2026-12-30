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
  message,
  Modal,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from 'ant-design-vue';

import {
  createEmailTemplate,
  deleteEmailTemplate,
  getEmailTemplateList,
  setEmailTemplateEnabled,
  updateEmailTemplate,
} from '#/api';

defineOptions({ name: 'EmailTemplate' });

const templateVariables = [
  { label: '客户名称', value: '{{customerName}}' },
  { label: '订单号', value: '{{orderNo}}' },
  { label: '金额', value: '{{amount}}' },
  { label: '币种', value: '{{currency}}' },
  { label: '商户名称', value: '{{merchantName}}' },
];

const keyword = ref('');
const loading = ref(false);
const list = ref<EmailApi.Template[]>([]);
const activeField = ref<'content' | 'subject'>('content');

const filtered = computed(() => {
  const text = keyword.value.trim().toLowerCase();
  if (!text) {
    return list.value;
  }
  return list.value.filter(
    (item) =>
      item.name.toLowerCase().includes(text) ||
      item.code.toLowerCase().includes(text) ||
      item.subject.toLowerCase().includes(text),
  );
});

const enabledCount = computed(
  () => list.value.filter((item) => item.enabled).length,
);

const columns = [
  { title: '模板名称', dataIndex: 'name', key: 'name', width: 160 },
  { title: '模板编码', dataIndex: 'code', key: 'code', width: 140 },
  { title: '邮件标题', dataIndex: 'subject', key: 'subject' },
  { title: '状态', dataIndex: 'enabled', key: 'enabled', width: 90 },
  { title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 180 },
  { title: '操作', key: 'actions', width: 140 },
];

const editOpen = ref(false);
const editingId = ref<number>();
const editForm = reactive({
  name: '',
  code: '',
  subject: '',
  content: '',
  enabled: true,
});

async function loadList() {
  loading.value = true;
  try {
    list.value = (await getEmailTemplateList()) || [];
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  editForm.name = '';
  editForm.code = '';
  editForm.subject = '';
  editForm.content = '';
  editForm.enabled = true;
  activeField.value = 'content';
}

function openCreate() {
  editingId.value = undefined;
  resetForm();
  editOpen.value = true;
}

function openEdit(row: EmailApi.Template) {
  editingId.value = row.id;
  editForm.name = row.name;
  editForm.code = row.code;
  editForm.subject = row.subject;
  editForm.content = row.content;
  editForm.enabled = row.enabled;
  activeField.value = 'content';
  editOpen.value = true;
}

function insertVariable(value: string) {
  if (activeField.value === 'subject') {
    editForm.subject += value;
    return;
  }
  editForm.content += value;
}

async function saveEdit() {
  const name = editForm.name.trim();
  const code = editForm.code.trim();
  const subject = editForm.subject.trim();
  const content = editForm.content.trim();
  if (!name || !subject || !content || (!editingId.value && !code)) {
    message.warning('请填写模板名称、编码、标题和内容');
    return;
  }
  const templateId = editingId.value;
  await (templateId
    ? updateEmailTemplate(templateId, {
        name,
        subject,
        content: editForm.content,
        enabled: editForm.enabled,
      })
    : createEmailTemplate({
        name,
        code,
        subject,
        content: editForm.content,
        enabled: editForm.enabled,
      }));
  editOpen.value = false;
  message.success(editingId.value ? '模板已保存' : '模板已新增');
  await loadList();
}

async function toggleEnabled(row: EmailApi.Template, checked: boolean) {
  await setEmailTemplateEnabled(row.id, checked);
  row.enabled = checked;
  message.success(checked ? '已启用' : '已停用');
}

function removeTemplate(row: EmailApi.Template) {
  Modal.confirm({
    title: '删除邮件模板',
    content: `确认删除 ${row.name || row.code}？`,
    async onOk() {
      await deleteEmailTemplate(row.id);
      message.success('已删除');
      await loadList();
    },
  });
}

onMounted(() => {
  void loadList();
});
</script>

<template>
  <Page title="邮件模板">
    <Card :bordered="false" class="mb-4">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="text-muted-foreground text-sm">
          发信时从已启用的模板中随机选一份。当前启用
          {{ enabledCount }} 份，共 {{ list.length }} 份。
        </div>
        <Button type="primary" @click="openCreate">
          <template #icon>
            <IconifyIcon icon="lucide:plus" />
          </template>
          新增模板
        </Button>
      </div>
      <Form layout="inline">
        <FormItem label="关键词">
          <Input
            v-model:value="keyword"
            allow-clear
            class="!w-64"
            placeholder="模板名称 / 编码 / 标题"
          />
        </FormItem>
        <FormItem>
          <Button @click="keyword = ''">
            <template #icon>
              <IconifyIcon icon="lucide:rotate-ccw" />
            </template>
            重置
          </Button>
        </FormItem>
      </Form>
    </Card>

    <Card :bordered="false">
      <Table
        :columns="columns"
        :data-source="filtered"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'enabled'">
            <Switch
              :checked="(record as EmailApi.Template).enabled"
              @change="
                (checked) =>
                  toggleEnabled(record as EmailApi.Template, !!checked)
              "
            />
          </template>
          <template v-else-if="column.key === 'actions'">
            <Space>
              <Button
                size="small"
                type="link"
                @click="openEdit(record as EmailApi.Template)"
              >
                编辑
              </Button>
              <Button
                size="small"
                type="link"
                danger
                @click="removeTemplate(record as EmailApi.Template)"
              >
                删除
              </Button>
            </Space>
          </template>
          <template v-else-if="column.key === 'code'">
            <Tag>{{ (record as EmailApi.Template).code }}</Tag>
          </template>
        </template>
      </Table>
    </Card>

    <Modal
      v-model:open="editOpen"
      :title="editingId ? '编辑邮件模板' : '新增邮件模板'"
      width="720px"
      @ok="saveEdit"
    >
      <Form layout="vertical">
        <FormItem label="模板名称" required>
          <Input v-model:value="editForm.name" />
        </FormItem>
        <FormItem label="模板编码" required>
          <Input
            v-model:value="editForm.code"
            :disabled="!!editingId"
            placeholder="例如 order_paid"
          />
        </FormItem>
        <FormItem label="邮件标题" required>
          <Input
            v-model:value="editForm.subject"
            @click="activeField = 'subject'"
            @focus="activeField = 'subject'"
          />
        </FormItem>
        <FormItem label="邮件内容" required>
          <Input.TextArea
            v-model:value="editForm.content"
            :rows="8"
            @click="activeField = 'content'"
            @focus="activeField = 'content'"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            :value="editForm.enabled ? '1' : '0'"
            :options="[
              { label: '启用', value: '1' },
              { label: '停用', value: '0' },
            ]"
            @change="(value) => (editForm.enabled = value === '1')"
          />
        </FormItem>
        <div class="text-muted-foreground mb-2 text-xs">
          点击变量插入到{{ activeField === 'subject' ? '标题' : '内容' }}
        </div>
        <div class="flex flex-wrap gap-2">
          <Button
            v-for="item in templateVariables"
            :key="item.value"
            size="small"
            @mousedown.prevent
            @click="insertVariable(item.value)"
          >
            {{ item.label }}
          </Button>
        </div>
      </Form>
    </Modal>
  </Page>
</template>
