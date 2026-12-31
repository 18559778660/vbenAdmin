<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { DashboardApi } from '#/api';

import { computed, onMounted, ref, watch } from 'vue';

import { EchartsUI, registerMap, useEcharts } from '@vben/plugins/echarts';
import { preferences, usePreferences } from '@vben/preferences';

import { WORLD_MAP_NAMES } from './map-region';
import worldJson from './world.json';

const props = withDefaults(
  defineProps<{
    stats?: DashboardApi.HomeCountryStat[];
  }>(),
  {
    stats: () => [],
  },
);

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);
const { isDark } = usePreferences();
const mapReady = ref(false);

const regionNames = new Intl.DisplayNames(['zh-CN'], { type: 'region' });

function toEchartsColor(value: string) {
  const matched = value.match(/^hsla?\((.+)\)$/i);
  if (!matched?.[1] || matched[1].includes(',')) {
    return value;
  }
  const [channels, alpha] = matched[1].split('/');
  const parts = channels?.trim().split(/\s+/) ?? [];
  if (parts.length < 3) {
    return value;
  }
  if (alpha) {
    return `hsla(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha.trim()})`;
  }
  return `hsl(${parts[0]}, ${parts[1]}, ${parts[2]})`;
}

function tokenColor(name: string, alpha?: number) {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  if (!raw) {
    return alpha === undefined ? '#1677ff' : `rgba(22, 119, 255, ${alpha})`;
  }
  return toEchartsColor(
    alpha === undefined ? `hsl(${raw})` : `hsl(${raw} / ${alpha})`,
  );
}

function countryLabel(item: DashboardApi.HomeCountryStat) {
  if (!item.code) {
    return '未填写';
  }
  try {
    return regionNames.of(item.code) || item.name || item.code;
  } catch {
    return item.name || item.code;
  }
}

const ranking = computed(() => props.stats.slice(0, 8));

const mapData = computed(() => {
  const rows: {
    amount: number;
    countryLabel: string;
    name: string;
    orderCount: number;
    value: number;
  }[] = [];
  for (const item of props.stats) {
    const name = WORLD_MAP_NAMES[item.code];
    if (!name) {
      continue;
    }
    rows.push({
      amount: item.amount,
      countryLabel: countryLabel(item),
      name,
      orderCount: item.orderCount,
      value: item.orderCount,
    });
  }
  return rows;
});

function renderChart() {
  if (!mapReady.value) {
    return;
  }

  const axisColor = tokenColor('--muted-foreground');
  const borderColor = tokenColor('--border');
  const areaColor = tokenColor('--muted');
  const emphasisColor = tokenColor('--primary', 0.72);
  const maxValue = Math.max(1, ...mapData.value.map((item) => item.value));

  renderEcharts({
    series: [
      {
        data: mapData.value,
        emphasis: {
          itemStyle: { areaColor: emphasisColor },
          label: { show: false },
        },
        itemStyle: {
          areaColor,
          borderColor,
          borderWidth: 0.6,
        },
        map: 'world',
        name: '成功订单',
        roam: true,
        type: 'map',
      },
    ],
    tooltip: {
      formatter: (raw) => {
        const params = Array.isArray(raw) ? raw[0] : raw;
        const data = params?.data as
          | undefined
          | {
              amount?: number;
              countryLabel?: string;
              orderCount?: number;
            };
        if (!data) {
          return `${params?.name || ''}<br/>暂无成功订单`;
        }
        return `${data.countryLabel || params?.name}<br/>订单 ${data.orderCount ?? 0}<br/>金额 ${Number(data.amount ?? 0).toFixed(2)} USD`;
      },
      trigger: 'item',
    },
    visualMap: {
      bottom: 8,
      calculable: false,
      inRange: {
        color: [tokenColor('--primary', 0.18), tokenColor('--primary')],
      },
      left: 8,
      max: maxValue,
      min: 0,
      text: ['多', '少'],
      textStyle: { color: axisColor },
    },
  });
}

onMounted(async () => {
  registerMap(
    'world',
    worldJson as unknown as Parameters<typeof registerMap>[1],
  );
  mapReady.value = true;
  renderChart();
});

watch(
  () => [
    props.stats,
    isDark.value,
    preferences.theme.builtinType,
    preferences.theme.colorPrimary,
  ],
  () => {
    renderChart();
  },
  { deep: true },
);
</script>

<template>
  <div
    class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(260px,0.8fr)] xl:gap-8"
  >
    <div class="h-[420px]">
      <EchartsUI ref="chartRef" />
    </div>
    <div
      class="border-border flex flex-col justify-center border-t pt-6 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-8"
    >
      <div v-if="ranking.length === 0" class="text-muted-foreground text-sm">
        暂无国家数据
      </div>
      <div v-else class="space-y-3">
        <div
          v-for="(item, index) in ranking"
          :key="item.code || 'empty'"
          class="flex items-center justify-between gap-3"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="bg-muted text-muted-foreground flex size-6 shrink-0 items-center justify-center rounded-md text-xs"
            >
              {{ index + 1 }}
            </div>
            <div class="truncate text-sm">{{ countryLabel(item) }}</div>
          </div>
          <div class="text-right">
            <div class="text-sm font-medium">{{ item.orderCount }} 单</div>
            <div class="text-muted-foreground text-xs">
              {{ item.amount.toFixed(2) }} USD
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
