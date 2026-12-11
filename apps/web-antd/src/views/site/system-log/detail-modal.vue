<script lang="ts" setup>
import type { SystemLogApi } from '#/api/system-log';

import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Descriptions,
  message,
  Modal,
  RadioButton,
  RadioGroup,
} from 'ant-design-vue';

import LogTree from './log-tree.vue';
import {
  ACTION_LABELS,
  parseLogPayload,
  payloadToJsonValue,
  prettyJson,
} from './shared';

const props = defineProps<{
  open: boolean;
  row: null | SystemLogApi.SystemLog;
}>();

const emit = defineEmits<{
  'update:open': [boolean];
}>();

const DescriptionsItem = Descriptions.Item;

type ViewMode = 'json' | 'readable';

const viewMode = ref<ViewMode>('readable');

const parsedRequest = computed(() => parseLogPayload(props.row?.request));
const parsedResponse = computed(() => parseLogPayload(props.row?.response));

const requestJsonText = computed(() =>
  prettyJson(payloadToJsonValue(parsedRequest.value)),
);
const responseJsonText = computed(() =>
  prettyJson(payloadToJsonValue(parsedResponse.value)),
);

const hasRequest = computed(() => !!parsedRequest.value.raw);
const hasResponse = computed(() => !!parsedResponse.value.raw);

watch(
  () => props.row?.id,
  () => {
    viewMode.value = 'readable';
  },
);

function close() {
  emit('update:open', false);
}

async function copyJson() {
  const parts: string[] = [];
  if (requestJsonText.value) {
    parts.push(`请求\n${requestJsonText.value}`);
  }
  if (responseJsonText.value) {
    parts.push(`响应\n${responseJsonText.value}`);
  }
  const text = parts.join('\n\n');
  if (!text) {
    message.warning('没有可复制的内容');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    message.success('已复制 JSON');
  } catch {
    message.error('复制失败');
  }
}
</script>

<template>
  <Modal
    :open="open"
    :title="row ? `请求日志 #${row.id}` : '请求日志'"
    destroy-on-close
    width="920px"
    @cancel="close"
    @update:open="emit('update:open', $event)"
  >
    <template #footer>
      <Button type="primary" @click="close">知道了</Button>
    </template>
    <div v-if="row" class="space-y-4 pt-1">
      <Descriptions :column="2" bordered size="small">
        <DescriptionsItem label="动作">
          {{ ACTION_LABELS[row.action] || row.action }}
        </DescriptionsItem>
        <DescriptionsItem label="结果">
          <span :class="row.ok ? 'text-green-600' : 'text-red-500'">
            {{ row.ok ? '成功' : '失败' }}
          </span>
        </DescriptionsItem>
        <DescriptionsItem label="域名">
          {{ row.domain || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="操作人">
          {{ row.createdBy || '-' }}
        </DescriptionsItem>
        <DescriptionsItem :span="2" label="地址">
          <span class="break-all font-mono text-xs">{{
            row.target || '-'
          }}</span>
        </DescriptionsItem>
        <DescriptionsItem :span="2" label="摘要">
          {{ row.message || '-' }}
        </DescriptionsItem>
        <DescriptionsItem :span="2" label="时间">
          {{ row.createdAt || '-' }}
        </DescriptionsItem>
      </Descriptions>

      <div class="flex items-center justify-between">
        <RadioGroup v-model:value="viewMode" button-style="solid" size="small">
          <RadioButton value="readable">可读</RadioButton>
          <RadioButton value="json">JSON</RadioButton>
        </RadioGroup>
        <Button size="small" @click="copyJson">
          <template #icon>
            <IconifyIcon class="size-3.5" icon="lucide:copy" />
          </template>
          复制 JSON
        </Button>
      </div>

      <div
        v-if="viewMode === 'json'"
        class="max-h-[520px] space-y-3 overflow-auto pr-1"
      >
        <section class="rounded-md border border-border/80">
          <div
            class="border-b border-border/80 bg-muted/40 px-3 py-1.5 text-xs font-medium"
          >
            请求
          </div>
          <pre
            class="max-h-[320px] overflow-auto bg-muted/50 p-3 font-mono text-xs leading-5"
            >{{ requestJsonText || '无' }}</pre>
        </section>
        <section class="rounded-md border border-border/80">
          <div
            class="border-b border-border/80 bg-muted/40 px-3 py-1.5 text-xs font-medium"
          >
            响应（对方返回）
          </div>
          <pre
            class="max-h-[240px] overflow-auto bg-muted/50 p-3 font-mono text-xs leading-5"
            >{{ responseJsonText || '无' }}</pre>
        </section>
      </div>

      <div v-else class="max-h-[520px] space-y-3 overflow-auto pr-1">
        <section class="rounded-md border border-border/80">
          <div
            class="border-b border-border/80 bg-muted/40 px-3 py-1.5 text-xs font-medium"
          >
            请求
          </div>
          <div
            v-if="!hasRequest"
            class="text-muted-foreground px-3 py-3 text-xs"
          >
            无
          </div>
          <div v-else class="space-y-3 px-3 py-3">
            <div v-if="parsedRequest.headers">
              <div class="text-muted-foreground mb-1.5 text-[11px]">请求头</div>
              <div
                class="divide-y divide-border/60 rounded-md border border-border/70"
              >
                <div
                  v-for="(value, key) in parsedRequest.headers"
                  :key="key"
                  class="grid grid-cols-[minmax(120px,200px)_1fr] gap-x-3 px-2.5 py-1.5 font-mono text-[11px] leading-5"
                >
                  <div class="text-muted-foreground break-all">{{ key }}</div>
                  <div class="min-w-0 break-all">{{ value }}</div>
                </div>
              </div>
            </div>
            <div>
              <div
                v-if="parsedRequest.headers"
                class="text-muted-foreground mb-1.5 text-[11px]"
              >
                请求体
              </div>
              <LogTree :value="parsedRequest.body" />
            </div>
          </div>
        </section>

        <section class="rounded-md border border-border/80">
          <div
            class="border-b border-border/80 bg-muted/40 px-3 py-1.5 text-xs font-medium"
          >
            响应（对方返回）
          </div>
          <div
            v-if="!hasResponse"
            class="text-muted-foreground px-3 py-3 text-xs"
          >
            无
          </div>
          <div v-else class="px-3 py-3">
            <LogTree :value="parsedResponse.body" />
          </div>
        </section>
      </div>
    </div>
  </Modal>
</template>
