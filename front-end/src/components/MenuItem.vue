<template>
  <a-sub-menu
    v-if="menu.children && menu.children.length > 0"
    :key="menu.id"
  >
    <template #title>
      <span>
        <component 
          v-if="menu.icon" 
          :is="menu.icon" 
          style="font-size: 16px; vertical-align: middle;"
        />
        <span style="margin-left: 8px;">{{ menu.name }}</span>
      </span>
    </template>
    <template v-for="child in menu.children" :key="child.id">
      <MenuItem :menu="child" />
    </template>
  </a-sub-menu>
  <a-menu-item v-else :key="menu.id">
    <component 
      v-if="menu.icon" 
      :is="menu.icon" 
      style="font-size: 16px; vertical-align: middle;"
    />
    <span style="margin-left: 8px;">{{ menu.name }}</span>
  </a-menu-item>
</template>

<script setup lang="ts">
import type { Menu } from '../types/menu';

// 定义Props
defineProps<{
  menu: Menu;
}>();
</script>