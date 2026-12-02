<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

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

function renderChart() {
  renderEcharts({
    color: ['#5B8FF9', '#5AD8A6'],
    grid: {
      bottom: 28,
      containLabel: true,
      left: 48,
      right: 28,
      top: 48,
    },
    legend: {
      data: ['订单量', '金额'],
      itemGap: 36,
      left: 0,
      orient: 'horizontal',
      top: 0,
    },
    series: [
      {
        areaStyle: { color: 'rgba(91, 143, 249, 0.28)' },
        data: props.orderCounts,
        name: '订单量',
        smooth: true,
        type: 'line',
        yAxisIndex: 0,
      },
      {
        areaStyle: { color: 'rgba(90, 216, 166, 0.35)' },
        data: props.amounts,
        name: '金额',
        smooth: true,
        type: 'line',
        yAxisIndex: 1,
      },
    ],
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: {
        hideOverlap: true,
        margin: 14,
      },
      boundaryGap: false,
      data: props.labels,
      type: 'category',
    },
    yAxis: [
      {
        splitNumber: 4,
        type: 'value',
      },
      {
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
  () => [props.labels, props.orderCounts, props.amounts],
  () => {
    renderChart();
  },
  { deep: true },
);
</script>

<template>
  <EchartsUI ref="chartRef" />
</template>
