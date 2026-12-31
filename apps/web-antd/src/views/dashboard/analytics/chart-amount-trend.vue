<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { preferences, usePreferences } from '@vben/preferences';

const props = withDefaults(
  defineProps<{
    amounts?: number[];
    labels?: string[];
    orderCounts?: number[];
  }>(),
  {
    amounts: () => [],
    labels: () => [],
    orderCounts: () => [],
  },
);

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);
const { isDark } = usePreferences();

function tokenColor(name: string, alpha?: number) {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  if (!raw) {
    return alpha === undefined ? '#1677ff' : `rgb(22 119 255 / ${alpha})`;
  }
  return alpha === undefined ? `hsl(${raw})` : `hsl(${raw} / ${alpha})`;
}

function shortLabel(label: string) {
  return label.length >= 10 ? label.slice(5) : label;
}

function renderChart() {
  const orderColor = tokenColor('--primary');
  const amountColor = tokenColor('--success');
  const axisColor = tokenColor('--muted-foreground');
  const splitColor = tokenColor('--border');

  renderEcharts({
    color: [orderColor, amountColor],
    grid: {
      bottom: 8,
      containLabel: true,
      left: 8,
      right: 8,
      top: 36,
    },
    legend: {
      data: ['订单量', '金额'],
      itemGap: 20,
      right: 0,
      textStyle: { color: axisColor },
      top: 0,
    },
    series: [
      {
        barMaxWidth: 28,
        data: props.orderCounts,
        itemStyle: { borderRadius: [4, 4, 0, 0], color: orderColor },
        name: '订单量',
        type: 'bar',
        yAxisIndex: 0,
      },
      {
        data: props.amounts,
        lineStyle: { width: 2 },
        name: '金额',
        showSymbol: true,
        smooth: true,
        symbolSize: 7,
        type: 'line',
        yAxisIndex: 1,
      },
    ],
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: {
        color: axisColor,
        formatter: (value: string) => shortLabel(value),
      },
      axisLine: { lineStyle: { color: splitColor } },
      axisTick: { show: false },
      data: props.labels,
      type: 'category',
    },
    yAxis: [
      {
        axisLabel: { color: axisColor },
        minInterval: 1,
        splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
        splitNumber: 4,
        type: 'value',
      },
      {
        axisLabel: { color: axisColor },
        splitLine: { show: false },
        splitNumber: 4,
        type: 'value',
      },
    ],
  });
}

onMounted(() => {
  renderChart();
});

watch(
  () => [
    props.labels,
    props.orderCounts,
    props.amounts,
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
  <EchartsUI ref="chartRef" />
</template>
