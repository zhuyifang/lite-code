<template>
  <a-menu
    v-model:selectedKeys="selectedKeys"
    v-model:openKeys="openKeys"
    mode="inline"
    :theme="theme"
    @click="handleMenuClick"
  >
    <template v-for="menu in menuTree" :key="menu.id">
      <MenuItem :menu="menu" />
    </template>
  </a-menu>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import type { Menu } from '../types/menu';
import MenuItem from './MenuItem.vue';
import apiClient from '../utils/axios';

// Props
const props = defineProps<{
  theme?: 'light' | 'dark';
  companyId?: number;
}>();

// Router & Route
const router = useRouter();
const route = useRoute();

// Reactive data
const menus = ref<Menu[]>([]);
const selectedKeys = ref<string[]>([]);
const openKeys = ref<string[]>([]);

// Computed
const menuTree = computed(() => {
  // 构建菜单树形结构
  const menuMap = new Map<number, Menu>();
  const tree: Menu[] = [];

  // 先将所有菜单项放入map中
  menus.value.forEach((menu: Menu) => {
    menuMap.set(menu.id!, { ...menu, children: [] });
  });

  // 构建树形结构
  menus.value.forEach((menu: Menu) => {
    const menuNode = menuMap.get(menu.id!)!;
    if (menu.parent_id === null || menu.parent_id === undefined) {
      // 根节点
      tree.push(menuNode);
    } else {
      // 子节点
      const parent = menuMap.get(menu.parent_id);
      if (parent) {
        parent.children!.push(menuNode);
      }
    }
  });

  return tree;
});

// Methods
const fetchMenus = async () => {
  try {
    let response;
    if (props.companyId) {
      response = await apiClient.get(`/menus/company/${props.companyId}`);
    } else {
      response = await apiClient.get('/menus');
    }
    menus.value = response.data;
    
    console.log('获取到的菜单数据:', menus.value);

    // 设置当前路由对应的菜单选中状态
    const currentPath = route.path;
    const currentMenu = menus.value.find((menu: Menu) => menu.path === currentPath);
    if (currentMenu) {
      selectedKeys.value = [String(currentMenu.id)];

      // 展开父级菜单
      let parentId = currentMenu.parent_id;
      while (parentId) {
        openKeys.value.push(String(parentId));
        const parentMenu = menus.value.find((menu: Menu) => menu.id === parentId);
        parentId = parentMenu?.parent_id;
      }
    }
  } catch (error) {
    console.error('获取菜单失败:', error);
  }
};

const handleMenuClick = ({ key }: { item: any; key: number | string }) => {
  console.log('点击菜单项，key:', key);
  
  // 在菜单树中查找对应的菜单项
  const findMenu = (menuList: Menu[]): Menu | undefined => {
    for (const menu of menuList) {
      if (menu.id === key || String(menu.id) === key) {
        return menu;
      }
      if (menu.children && menu.children.length > 0) {
        const found = findMenu(menu.children);
        if (found) {
          return found;
        }
      }
    }
    return undefined;
  };
  
  const menu = findMenu(menuTree.value);
  console.log('找到的菜单项:', menu);
  if (menu && menu.path) {
    console.log('导航到路径:', menu.path);
    router.push(menu.path);
  }
};

// Lifecycle
onMounted(() => {
  fetchMenus();
});
</script>