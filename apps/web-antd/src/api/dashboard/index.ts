import { requestClient } from '#/api/request';

export namespace DashboardApi {
  export interface HomeOverview {
    successOrderCount: number;
    successAmount: number;
    todayOrderCount: number;
    todayAmount: number;
    yesterdayOrderCount: number;
    yesterdayAmount: number;
    monthOrderCount: number;
    monthAmount: number;
    lastMonthOrderCount: number;
    lastMonthAmount: number;
    dailyLabels: string[];
    dailyOrderCounts: number[];
    dailyAmounts: number[];
    countryStats: HomeCountryStat[];
  }

  export interface HomeCountryStat {
    code: string;
    name: string;
    orderCount: number;
    amount: number;
  }
}

export async function getHomeOverview() {
  return requestClient.get<DashboardApi.HomeOverview>('/dashboard/overview');
}
