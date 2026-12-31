<script lang="ts" setup>
import type { DashboardApi } from '#/api';

import { computed, onMounted, reactive } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Card } from 'ant-design-vue';

import { getHomeOverview } from '#/api';

import ChartAmountTrend from './chart-amount-trend.vue';
import ChartCountryMap from './chart-country-map.vue';
import { formatAmount, formatCount } from './mock-data';

defineOptions({ name: 'PaymentAnalytics' });

const overview = reactive({
  successOrderCount: 0,
  successAmount: 0,
  todayOrderCount: 0,
  todayAmount: 0,
  yesterdayOrderCount: 0,
  yesterdayAmount: 0,
  monthOrderCount: 0,
  monthAmount: 0,
  lastMonthOrderCount: 0,
  lastMonthAmount: 0,
  dailyLabels: [] as string[],
  dailyOrderCounts: [] as number[],
  dailyAmounts: [] as number[],
  countryStats: [] as DashboardApi.HomeCountryStat[],
});

const summaryCards = computed(() => [
  {
    hint: `昨日 ${formatCount(overview.yesterdayOrderCount)}`,
    icon: 'lucide:calendar-check',
    label: '今日成功订单',
    value: formatCount(overview.todayOrderCount),
  },
  {
    hint: `昨日 ${formatAmount(overview.yesterdayAmount)}`,
    icon: 'lucide:wallet',
    label: '今日成功金额',
    value: formatAmount(overview.todayAmount),
  },
  {
    hint: '累计已支付',
    icon: 'lucide:shopping-bag',
    label: '成功订单数',
    value: formatCount(overview.successOrderCount),
  },
  {
    hint: '累计已支付，单位 USD',
    icon: 'lucide:circle-dollar-sign',
    label: '成功金额',
    value: formatAmount(overview.successAmount),
  },
]);

const monthRows = computed(() => [
  {
    current: formatCount(overview.monthOrderCount),
    label: '订单数',
    previous: formatCount(overview.lastMonthOrderCount),
  },
  {
    current: formatAmount(overview.monthAmount),
    label: '订单金额',
    previous: formatAmount(overview.lastMonthAmount),
  },
]);

onMounted(async () => {
  try {
    const data = await getHomeOverview();
    Object.assign(overview, data);
    overview.countryStats = data.countryStats ?? [];
  } catch {
    // 错误提示由请求拦截器处理
  }
});
</script>

<template>
  <Page auto-content-height>
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        v-for="item in summaryCards"
        :key="item.label"
        :bordered="false"
        class="shadow-none"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <div class="text-muted-foreground text-sm">{{ item.label }}</div>
            <div class="mt-3 text-3xl font-semibold tracking-tight">
              {{ item.value }}
            </div>
            <div class="text-muted-foreground mt-2 text-xs">
              {{ item.hint }}
            </div>
          </div>
          <div
            class="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg"
          >
            <IconifyIcon class="size-5" :icon="item.icon" />
          </div>
        </div>
      </Card>
    </div>

    <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
      <Card :bordered="false" class="shadow-none xl:col-span-2">
        <div class="mb-1 text-base font-medium">近 7 日趋势</div>
        <div class="text-muted-foreground mb-4 text-sm">
          按北京时间统计每日成功订单和金额
        </div>
        <div class="h-[320px]">
          <ChartAmountTrend
            :amounts="overview.dailyAmounts"
            :labels="overview.dailyLabels"
            :order-counts="overview.dailyOrderCounts"
          />
        </div>
      </Card>

      <Card :bordered="false" class="shadow-none">
        <div class="text-base font-medium">本月与上月</div>
        <div class="text-muted-foreground mt-1 text-sm">成功订单对比</div>
        <div class="mt-6 space-y-6">
          <div v-for="row in monthRows" :key="row.label">
            <div class="text-muted-foreground mb-3 text-sm">
              {{ row.label }}
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div class="bg-muted/50 rounded-lg px-3 py-3">
                <div class="text-muted-foreground text-xs">本月</div>
                <div class="mt-1 text-xl font-semibold">{{ row.current }}</div>
              </div>
              <div class="rounded-lg px-3 py-3">
                <div class="text-muted-foreground text-xs">上月</div>
                <div class="mt-1 text-xl font-semibold">{{ row.previous }}</div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>

    <div class="mt-4">
      <Card :bordered="false" class="shadow-none">
        <div class="text-base font-medium">成功订单分布</div>
        <div class="text-muted-foreground mt-1 mb-4 text-sm">
          按收货国家统计已支付订单，没有收货国家时使用账单国家
        </div>
        <ChartCountryMap :stats="overview.countryStats" />
      </Card>
    </div>
  </Page>
</template>
