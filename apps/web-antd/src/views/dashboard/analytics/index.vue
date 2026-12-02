<script lang="ts" setup>
import { onMounted, reactive } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { getHomeOverview } from '#/api';

import ChartAmountTrend from './chart-amount-trend.vue';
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
});

onMounted(async () => {
  try {
    const data = await getHomeOverview();
    Object.assign(overview, data);
  } catch {
    // 错误提示由请求拦截器处理
  }
});
</script>

<template>
  <div class="p-5">
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div
        class="flex items-center gap-4 rounded-md bg-[#2ec7c9] px-6 py-5 text-white"
      >
        <div
          class="flex size-14 items-center justify-center rounded-md bg-white/20"
        >
          <IconifyIcon class="size-8" icon="lucide:shopping-bag" />
        </div>
        <div>
          <div class="text-3xl font-semibold leading-none">
            {{ formatCount(overview.successOrderCount) }}
          </div>
          <div class="mt-2 text-sm text-white/90">成功订单数</div>
        </div>
      </div>
      <div
        class="flex items-center gap-4 rounded-md bg-[#52c41a] px-6 py-5 text-white"
      >
        <div
          class="flex size-14 items-center justify-center rounded-md bg-white/20"
        >
          <IconifyIcon class="size-8" icon="lucide:dollar-sign" />
        </div>
        <div>
          <div class="text-3xl font-semibold leading-none">
            {{ formatAmount(overview.successAmount) }}
          </div>
          <div class="mt-2 text-sm text-white/90">成功金额</div>
        </div>
      </div>
    </div>

    <div class="mt-4 rounded-md border border-border bg-card p-4">
      <div class="mb-3 text-base font-medium">每日订单和金额</div>
      <div class="flex flex-col gap-4 lg:flex-row">
        <div class="h-[360px] min-w-0 flex-1 overflow-visible">
          <ChartAmountTrend
            :amounts="overview.dailyAmounts"
            :labels="overview.dailyLabels"
            :order-counts="overview.dailyOrderCounts"
          />
        </div>
        <div
          class="grid shrink-0 grid-cols-2 gap-x-8 gap-y-6 lg:w-56 lg:grid-cols-1"
        >
          <div>
            <div class="flex items-center gap-1 text-green-600">
              <IconifyIcon class="size-4" icon="lucide:arrow-up-right" />
              <span class="text-xl font-semibold">
                {{ formatCount(overview.todayOrderCount) }}
              </span>
            </div>
            <div class="text-muted-foreground mt-1 text-sm">今日成功订单数</div>
          </div>
          <div>
            <div class="flex items-center gap-1 text-green-600">
              <IconifyIcon class="size-4" icon="lucide:arrow-up-right" />
              <span class="text-xl font-semibold">
                {{ formatAmount(overview.todayAmount) }}
              </span>
            </div>
            <div class="text-muted-foreground mt-1 text-sm">今日成功金额</div>
          </div>
          <div>
            <div class="flex items-center gap-1 text-green-600">
              <IconifyIcon class="size-4" icon="lucide:arrow-up-right" />
              <span class="text-xl font-semibold">
                {{ formatCount(overview.yesterdayOrderCount) }}
              </span>
            </div>
            <div class="text-muted-foreground mt-1 text-sm">昨日成功订单数</div>
          </div>
          <div>
            <div class="flex items-center gap-1 text-green-600">
              <IconifyIcon class="size-4" icon="lucide:arrow-up-right" />
              <span class="text-xl font-semibold">
                {{ formatAmount(overview.yesterdayAmount) }}
              </span>
            </div>
            <div class="text-muted-foreground mt-1 text-sm">昨日成功金额</div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <div class="rounded-md bg-[#52c41a] px-8 py-6 text-white">
        <div class="text-lg">本月订单数</div>
        <div class="mt-6 flex items-end justify-between gap-6">
          <div>
            <div class="text-3xl font-semibold">
              {{ formatCount(overview.monthOrderCount) }}
            </div>
            <div class="mt-2 text-sm text-white/90">订单数</div>
          </div>
          <div class="text-right">
            <div class="text-3xl font-semibold">
              {{ formatAmount(overview.monthAmount) }}
            </div>
            <div class="mt-2 text-sm text-white/90">订单金额</div>
          </div>
        </div>
      </div>
      <div class="rounded-md bg-[#1677ff] px-8 py-6 text-white">
        <div class="text-lg">上月订单数</div>
        <div class="mt-6 flex items-end justify-between gap-6">
          <div>
            <div class="text-3xl font-semibold">
              {{ formatCount(overview.lastMonthOrderCount) }}
            </div>
            <div class="mt-2 text-sm text-white/90">订单数</div>
          </div>
          <div class="text-right">
            <div class="text-3xl font-semibold">
              {{ formatAmount(overview.lastMonthAmount) }}
            </div>
            <div class="mt-2 text-sm text-white/90">订单金额</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
