import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import Login from '../views/auth/Login.vue';
import Home from '../views/Home.vue';
import UserPage from '../views/user/UserPage.vue';
import RolePage from '../views/role/RolePage.vue';
import MenuPage from '../views/menu/MenuPage.vue';
import PermissionPage from '../views/permission/PermissionPage.vue';

// 基础路由
const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'Home',
    component: Home,
    children: [
      {
        path: '/system/users',
        name: 'UserPage',
        component: UserPage
      },
      {
        path: '/system/roles',
        name: 'RolePage',
        component: RolePage
      },
      {
        path: '/system/menus',
        name: 'MenuPage',
        component: MenuPage
      },
      {
        path: '/system/permissions',
        name: 'PermissionPage',
        component: PermissionPage
      }
    ]
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router;