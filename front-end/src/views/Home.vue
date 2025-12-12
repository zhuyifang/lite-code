<template>
  <div>
    <a-layout style="min-height: 100vh">
      <a-layout-sider v-model:collapsed="collapsed" collapsible>
        <div class="logo" />
        <Menu :theme="'dark'" />
      </a-layout-sider>
      <a-layout>
        <a-layout-header style="background: #fff; padding: 0" />
        <a-layout-content style="margin: 0 16px">
          <a-breadcrumb style="margin: 16px 0">
            <a-breadcrumb-item>用户</a-breadcrumb-item>
            <a-breadcrumb-item>管理员</a-breadcrumb-item>
          </a-breadcrumb>
          <div :style="{ padding: '24px', background: '#fff', minHeight: '360px' }">
            <!-- 路由出口 -->
            <router-view />
          </div>
        </a-layout-content>
        <a-layout-footer style="text-align: center">
          LiteCode ©2025 Created by Ant Design Vue
        </a-layout-footer>
      </a-layout>
    </a-layout>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import Menu from '../components/Menu.vue';

const collapsed = ref(false);
</script>
<style scoped>
.logo {
  height: 32px;
  margin: 16px;
  background: rgba(255, 255, 255, 0.3);
}

.site-layout .site-layout-background {
  background: #fff;
}
[data-theme='dark'] .site-layout .site-layout-background {
  background: #141414;
}
</style>