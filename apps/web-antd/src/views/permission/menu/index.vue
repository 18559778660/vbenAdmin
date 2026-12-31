<script lang="ts" setup>
import type { SystemMenuApi } from '#/api/system/menu';

import { computed, h, onMounted, reactive, ref, watch } from 'vue';

import { IconPicker, Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  RadioButton,
  RadioGroup,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  TreeSelect,
} from 'ant-design-vue';

import {
  createMenu,
  deleteMenu,
  getMenuList,
  updateMenu,
} from '#/api/system/menu';
import { useAuthStore } from '#/store';

defineOptions({ name: 'PermissionMenu' });

const authStore = useAuthStore();

const PLACEHOLDER_COMPONENT = '/_shared/placeholder';
const SELF_COMPONENT = '/permission/menu/index';

function globKeyToComponent(file: string) {
  const key = file.replaceAll('\\', '/').replace(/\.vue(?:\?.*)?$/, '');
  if (key.startsWith('../../')) {
    return `/${key.slice('../../'.length)}`;
  }
  if (key === './index' || key === 'index') {
    return SELF_COMPONENT;
  }
  return '';
}

function isSelectablePage(component: string) {
  if (!/^\/[\w@-]+(?:\/[\w@.-]+)*$/.test(component)) {
    return false;
  }
  if (component.startsWith('/_core/') || component.startsWith('/demos/')) {
    return false;
  }
  return component === PLACEHOLDER_COMPONENT || component.endsWith('/index');
}

const pageComponents = [
  ...new Set([
    SELF_COMPONENT,
    ...Object.keys(import.meta.glob('../../**/*.vue')).map((file) =>
      globKeyToComponent(file),
    ),
  ]),
]
  .filter((component) => isSelectablePage(component))
  .toSorted((a, b) => {
    if (a === PLACEHOLDER_COMPONENT) return -1;
    if (b === PLACEHOLDER_COMPONENT) return 1;
    return a.localeCompare(b);
  });

const iconPickerInput = h(Input, { class: 'w-full' });

const loading = ref(false);
const saving = ref(false);
const menus = ref<SystemMenuApi.SystemMenu[]>([]);
const modalOpen = ref(false);
const editingId = ref<null | number>(null);
const lockedParentId = ref<null | number>(null);
const allowDerive = ref(false);

const typeOptions = [
  { label: '目录', value: 0 },
  { label: '菜单', value: 1 },
];

const statusOptions = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
];

const form = reactive({
  parentId: 0,
  name: '',
  title: '',
  path: '',
  component: '',
  ident: '',
  icon: '',
  authCode: '',
  type: 1,
  sort: 0,
  status: 1,
  hideInMenu: false,
  hideChildrenInMenu: false,
  affixTab: false,
});

const isEdit = computed(() => editingId.value !== null);
const parentLocked = computed(() => lockedParentId.value !== null);
const lockedParentTitle = computed(() => {
  if (!lockedParentId.value) return '';
  return findMenuById(menus.value, lockedParentId.value)?.title ?? '';
});
const modalTitle = computed(() => {
  if (isEdit.value) return '编辑菜单';
  if (parentLocked.value) return '新增下级';
  return '新增菜单';
});

const componentOptions = computed(() => {
  const options = pageComponents.map((value) => ({
    label:
      value === PLACEHOLDER_COMPONENT
        ? '占位页（功能未做）'
        : value.replace(/\/index$/, ''),
    value,
  }));
  if (
    form.component &&
    isSelectablePage(form.component) &&
    !options.some((item) => item.value === form.component)
  ) {
    options.unshift({
      label: `${form.component}（当前）`,
      value: form.component,
    });
  }
  return options.filter(
    (item) =>
      item.label !== '.' && item.label !== '..' && item.value !== './index',
  );
});

const parentTreeData = computed(() => {
  const mapNode = (nodes: SystemMenuApi.SystemMenu[]): any[] =>
    nodes
      .filter((item) => item.type !== 2)
      .map((item) => ({
        title: item.title,
        value: item.id,
        key: item.id,
        children: item.children?.length ? mapNode(item.children) : undefined,
      }));
  return [
    { title: '顶级菜单', value: 0, key: 0, children: mapNode(menus.value) },
  ];
});

const columns = [
  {
    title: '标题',
    dataIndex: 'title',
    key: 'title',
    width: 220,
  },
  {
    title: '类型',
    dataIndex: 'type',
    key: 'type',
    width: 90,
  },
  {
    title: '路由 Name',
    dataIndex: 'name',
    key: 'name',
    width: 160,
  },
  {
    title: '路径',
    dataIndex: 'path',
    key: 'path',
    width: 180,
  },
  {
    title: '组件',
    dataIndex: 'component',
    key: 'component',
    ellipsis: true,
  },
  {
    title: '权限码',
    dataIndex: 'authCode',
    key: 'authCode',
    width: 160,
  },
  {
    title: '排序',
    dataIndex: 'sort',
    key: 'sort',
    width: 80,
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 90,
  },
  {
    title: '操作',
    key: 'action',
    width: 220,
    fixed: 'right' as const,
  },
];

function typeLabel(type: number) {
  if (type === 0) return '目录';
  if (type === 1) return '菜单';
  if (type === 2) return '按钮';
  return String(type);
}

function typeColor(type: number) {
  if (type === 0) return 'processing';
  if (type === 2) return 'error';
  return 'default';
}

function findMenuById(
  items: SystemMenuApi.SystemMenu[],
  id: number,
): SystemMenuApi.SystemMenu | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children?.length) {
      const found = findMenuById(item.children, id);
      if (found) return found;
    }
  }
}

function lastPathSegment(path: string) {
  return path.split('/').findLast(Boolean) ?? '';
}

function joinPath(parentPath: string, child: string) {
  const parent = parentPath.replace(/\/$/, '');
  const segment = child.replace(/^\//, '');
  if (!parent) return `/${segment}`;
  return `${parent}/${segment}`;
}

function toPascalCase(path: string) {
  return path
    .split('/')
    .filter(Boolean)
    .map((segment) =>
      segment
        .split(/[-_]/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(''),
    )
    .join('');
}

function pathToAuthCode(path: string) {
  return path.replace(/^\//, '').split('/').filter(Boolean).join(':');
}

function titleToIdent(title: string) {
  const slug = title
    .trim()
    .toLowerCase()
    .replaceAll(/\s+/g, '-')
    .replaceAll(/[^a-z0-9-]/g, '')
    .replaceAll(/-+/g, '-')
    .replaceAll(/^-|-$/g, '');
  return slug || 'page';
}

function collectUsed(excludeId?: null | number) {
  const names = new Set<string>();
  const paths = new Set<string>();
  const walk = (items: SystemMenuApi.SystemMenu[]) => {
    for (const item of items) {
      if (item.id !== excludeId) {
        names.add(item.name);
        if (item.path) paths.add(item.path);
      }
      if (item.children?.length) walk(item.children);
    }
  };
  walk(menus.value);
  return { names, paths };
}

function uniqueName(base: string, used: Set<string>) {
  if (!base) return '';
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}${index}`)) index += 1;
  return `${base}${index}`;
}

function uniquePath(base: string, used: Set<string>) {
  if (!base) return '';
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}-${index}`)) index += 1;
  return `${base}-${index}`;
}

function applyDerivedFields() {
  const parent = form.parentId
    ? findMenuById(menus.value, form.parentId)
    : undefined;
  const parentPath = parent?.path ?? '';
  const { names, paths } = collectUsed(editingId.value);

  if (form.type === 0) {
    const ident = form.ident.trim().toLowerCase();
    form.component = '';
    form.authCode = '';
    if (!/^[a-z][a-z0-9-]*$/.test(ident)) {
      form.path = '';
      form.name = '';
      return;
    }
    form.path = uniquePath(joinPath(parentPath, ident), paths);
    form.name = uniqueName(toPascalCase(form.path), names);
    return;
  }

  if (!form.component) {
    form.path = '';
    form.name = '';
    form.authCode = '';
    return;
  }

  const basePath =
    form.component === PLACEHOLDER_COMPONENT
      ? joinPath(parentPath, titleToIdent(form.title))
      : form.component.replace(/\/index$/, '');
  form.path = uniquePath(basePath, paths);
  form.name = uniqueName(toPascalCase(form.path), names);
  form.authCode = pathToAuthCode(form.path);
}

watch(
  () => [form.type, form.parentId, form.component, form.ident, form.title],
  () => {
    if (allowDerive.value) applyDerivedFields();
  },
);

async function loadMenus() {
  loading.value = true;
  try {
    menus.value = await getMenuList();
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  form.parentId = 0;
  form.name = '';
  form.title = '';
  form.path = '';
  form.component = '';
  form.ident = '';
  form.icon = '';
  form.authCode = '';
  form.type = 1;
  form.sort = 0;
  form.status = 1;
  form.hideInMenu = false;
  form.hideChildrenInMenu = false;
  form.affixTab = false;
}

function openCreate(parentId = 0, lockParent = false) {
  editingId.value = null;
  lockedParentId.value = lockParent ? parentId : null;
  allowDerive.value = false;
  resetForm();
  form.parentId = parentId;
  allowDerive.value = true;
  applyDerivedFields();
  modalOpen.value = true;
}

function openEdit(row: SystemMenuApi.SystemMenu) {
  editingId.value = row.id;
  lockedParentId.value = null;
  allowDerive.value = false;
  form.parentId = row.parentId ?? 0;
  form.name = row.name;
  form.title = row.title;
  form.path = row.path ?? '';
  form.component = row.component ?? '';
  form.ident = row.type === 0 ? lastPathSegment(row.path ?? '') : '';
  form.icon = row.icon ?? '';
  form.authCode = row.authCode ?? '';
  form.type = row.type;
  form.sort = row.sort ?? 0;
  form.status = row.status ?? 1;
  form.hideInMenu = !!row.meta?.hideInMenu;
  form.hideChildrenInMenu = !!row.meta?.hideChildrenInMenu;
  form.affixTab = !!row.meta?.affixTab;
  allowDerive.value = true;
  modalOpen.value = true;
}

function onParentChange(value: null | number | string | undefined) {
  form.parentId = Number(value ?? 0);
}

function buildPayload(): SystemMenuApi.MenuPayload {
  const meta: Record<string, any> = {};
  if (form.hideInMenu) meta.hideInMenu = true;
  if (form.hideChildrenInMenu) meta.hideChildrenInMenu = true;
  if (form.affixTab) meta.affixTab = true;
  return {
    parentId: form.parentId || 0,
    name: form.name.trim(),
    title: form.title.trim(),
    path: form.path.trim(),
    component: form.type === 1 ? form.component.trim() : '',
    icon: form.icon.trim(),
    authCode: form.authCode.trim(),
    type: form.type,
    sort: form.sort,
    status: form.status,
    meta,
  };
}

async function handleSave() {
  if (!form.title.trim()) {
    message.warning('请填写标题');
    return;
  }
  if (form.type === 0 && !/^[a-z][a-z0-9-]*$/.test(form.ident.trim())) {
    message.warning('目录标识用小写英文，例如 permission');
    return;
  }
  if (form.type === 1 && !form.component.trim()) {
    message.warning('请选择要打开的页面');
    return;
  }
  if (form.type === 1 && !isSelectablePage(form.component.trim())) {
    message.warning('请选择有效页面');
    return;
  }
  if (!form.name.trim() || !form.path.trim()) {
    message.warning('路径还未生成，请先选页面或填写目录标识');
    return;
  }
  saving.value = true;
  try {
    const payload = buildPayload();
    if (editingId.value) {
      await updateMenu(editingId.value, payload);
      message.success('更新成功');
    } else {
      await createMenu(payload);
      message.success('创建成功');
    }
    modalOpen.value = false;
    await loadMenus();
    await authStore.reloadAccess();
  } finally {
    saving.value = false;
  }
}

function handleDelete(row: SystemMenuApi.SystemMenu) {
  Modal.confirm({
    title: '确认删除',
    content: `确定删除菜单「${row.title}」吗？有子菜单时无法删除。`,
    okType: 'danger',
    async onOk() {
      await deleteMenu(row.id);
      message.success('删除成功');
      await loadMenus();
      await authStore.reloadAccess();
    },
  });
}

function onEditClick(record: Record<string, any>) {
  openEdit(record as SystemMenuApi.SystemMenu);
}

function onDeleteClick(record: Record<string, any>) {
  handleDelete(record as SystemMenuApi.SystemMenu);
}

function onAppendClick(record: Record<string, any>) {
  openCreate(Number(record.id) || 0, true);
}

onMounted(loadMenus);
</script>

<template>
  <Page
    auto-content-height
    description="挂已有页面或占位页到侧边栏。路径和权限码会自动生成，保存后侧边栏立刻更新"
  >
    <div class="bg-card rounded-lg p-4">
      <div class="mb-4 flex justify-end">
        <Button type="primary" @click="openCreate(0)">新增菜单</Button>
      </div>

      <Table
        :columns="columns"
        :data-source="menus"
        :loading="loading"
        :pagination="false"
        :scroll="{ x: 1200 }"
        children-column-name="children"
        default-expand-all-rows
        row-key="id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'title'">
            <div class="flex items-center gap-2">
              <IconifyIcon
                v-if="record.icon"
                :icon="record.icon"
                class="size-4"
              />
              <span>{{ record.title }}</span>
            </div>
          </template>
          <template v-else-if="column.key === 'type'">
            <Tag :color="typeColor(record.type)">
              {{ typeLabel(record.type) }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <Tag :color="record.status === 1 ? 'success' : 'default'">
              {{ record.status === 1 ? '启用' : '禁用' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <Space>
              <Button
                v-if="record.type !== 2"
                size="small"
                type="link"
                @click="onAppendClick(record)"
              >
                新增下级
              </Button>
              <Button size="small" type="link" @click="onEditClick(record)">
                编辑
              </Button>
              <Button
                danger
                size="small"
                type="link"
                @click="onDeleteClick(record)"
              >
                删除
              </Button>
            </Space>
          </template>
        </template>
      </Table>
    </div>

    <Modal
      v-model:open="modalOpen"
      :confirm-loading="saving"
      :title="modalTitle"
      destroy-on-close
      width="640px"
      @ok="handleSave"
    >
      <Form class="mt-4" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <FormItem label="类型" required>
          <RadioGroup v-model:value="form.type" button-style="solid">
            <RadioButton
              v-for="item in typeOptions"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label="上级菜单">
          <Input v-if="parentLocked" :value="lockedParentTitle" disabled />
          <TreeSelect
            v-else
            v-model:value="form.parentId"
            :tree-data="parentTreeData"
            allow-clear
            class="w-full"
            placeholder="选择上级，默认顶级"
            tree-default-expand-all
            @change="onParentChange"
          />
        </FormItem>
        <FormItem label="标题" required>
          <Input v-model:value="form.title" placeholder="侧边栏显示标题" />
        </FormItem>
        <FormItem v-if="form.type === 0" label="目录标识" required>
          <Input
            v-model:value="form.ident"
            placeholder="小写英文，例如 permission"
          />
        </FormItem>
        <FormItem v-if="form.type === 1" label="打开页面" required>
          <Select
            v-model:value="form.component"
            :options="componentOptions"
            allow-clear
            class="w-full"
            option-filter-prop="label"
            placeholder="选已有页面，没有就选占位页"
            show-search
          />
        </FormItem>
        <FormItem v-if="form.type !== 2" label="图标">
          <IconPicker
            v-model="form.icon"
            :input-component="iconPickerInput"
            class="w-full"
            icon-slot="addonAfter"
            model-value-prop="value"
            prefix="lucide"
          />
        </FormItem>
        <FormItem v-if="form.type !== 2" label="路径">
          <Input v-model:value="form.path" disabled placeholder="自动生成" />
        </FormItem>
        <FormItem label="路由 Name">
          <Input v-model:value="form.name" disabled placeholder="自动生成" />
        </FormItem>
        <FormItem v-if="form.type === 1" label="权限码">
          <Input
            v-model:value="form.authCode"
            disabled
            placeholder="自动生成"
          />
        </FormItem>
        <FormItem label="排序">
          <InputNumber v-model:value="form.sort" class="w-full" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="statusOptions"
            class="w-full"
          />
        </FormItem>
        <FormItem v-if="form.type !== 2" label="隐藏菜单">
          <Switch v-model:checked="form.hideInMenu" />
        </FormItem>
        <FormItem v-if="form.type === 0" label="隐藏子菜单">
          <Switch v-model:checked="form.hideChildrenInMenu" />
          <div class="mt-1 text-xs text-gray-400">
            打开后侧边栏不显示子菜单，点击该目录不会打开页面。
          </div>
        </FormItem>
        <FormItem v-if="form.type === 1" label="固定标签">
          <Switch v-model:checked="form.affixTab" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
