<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useUserStore } from './stores/userStore';

// 这是一个路由容器组件，实际内容由路由决定
const userStore = useUserStore();

onMounted(() => {
  // 初始化用户状态
  userStore.initUserState();
  
  // 设置自动刷新令牌
  userStore.setupAutoRefresh();
});
</script>

<style>
#app {
  height: 100%;
}
</style>