import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    name: 'Dashboard',
    path: '/dashboard/analytics',
    component: () => import('#/views/dashboard/analytics/index.vue'),
    meta: {
      icon: 'lucide:home',
      order: -1,
      title: $t('page.dashboard.title'),
    },
  },
  {
    name: 'Workspace',
    path: '/dashboard/workspace',
    component: () => import('#/views/dashboard/workspace/index.vue'),
    meta: {
      hideInMenu: true,
      icon: 'carbon:workspace',
      title: $t('page.dashboard.workspace'),
    },
  },
];

export default routes;
