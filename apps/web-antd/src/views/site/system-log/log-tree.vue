<script lang="ts" setup>
import { fieldLabel, isPlainObject } from './shared';

defineOptions({ name: 'LogTree' });

defineProps<{
  value: unknown;
}>();

function isScalar(value: unknown) {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

function scalarText(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  return String(value);
}
</script>

<template>
  <span
    v-if="isScalar(value)"
    class="break-all"
    :class="
      value === null || value === undefined || value === ''
        ? 'text-muted-foreground'
        : ''
    "
  >
    {{ scalarText(value) }}
  </span>
  <div v-else-if="Array.isArray(value)" class="space-y-2">
    <div
      v-for="(item, index) in value"
      :key="index"
      class="rounded-md border border-border/70 bg-background px-2.5 py-2"
    >
      <div class="text-muted-foreground mb-1 text-[11px]">#{{ index + 1 }}</div>
      <LogTree :value="item" />
    </div>
  </div>
  <div v-else-if="isPlainObject(value)" class="divide-y divide-border/60">
    <div
      v-for="(child, key) in value"
      :key="String(key)"
      class="grid grid-cols-[minmax(108px,168px)_1fr] gap-x-3 py-1.5 first:pt-0 last:pb-0"
    >
      <div class="text-muted-foreground break-all pt-0.5 text-xs leading-5">
        {{ fieldLabel(String(key)) }}
      </div>
      <div class="min-w-0 text-xs leading-5">
        <LogTree :value="child" />
      </div>
    </div>
  </div>
  <span v-else class="break-all">{{ String(value) }}</span>
</template>
