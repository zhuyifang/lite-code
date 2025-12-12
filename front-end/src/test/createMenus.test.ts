import axios from 'axios';

// 创建 axios 实例
const apiClient = axios.create({
  baseURL: 'http://localhost:3000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

async function createSampleMenus() {
  try {
    console.log('开始创建示例菜单...');
    
    // 首先尝试登录获取访问令牌
    const loginResponse = await apiClient.post('/auth/login', {
      companyCode: 'PLATFORM_ADMIN',
      email: 'admin@admin.com',
      password: '123456'
    });
    
    const accessToken = loginResponse.data.data.access_token;
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    
    console.log('登录成功，开始创建菜单...');
    
    // 创建系统管理根菜单
    const systemMenu = await apiClient.post('/menus', {
      company_id: 0,
      parent_id: null,
      name: '系统管理',
      icon: 'SettingOutlined',
      path: '/system',
      component: 'Layout',
      sort_order: 1,
      is_visible: true,
      permission_key: 'system',
      description: '系统管理模块'
    });
    
    console.log('创建系统管理菜单:', systemMenu.data);
    
    // 创建用户管理子菜单
    const userMenu = await apiClient.post('/menus', {
      company_id: 0,
      parent_id: systemMenu.data.id,
      name: '用户管理',
      icon: 'UserOutlined',
      path: '/system/users',
      component: 'system/user/index',
      sort_order: 1,
      is_visible: true,
      permission_key: 'system:user',
      description: '用户管理'
    });
    
    console.log('创建用户管理菜单:', userMenu.data);
    
    // 创建角色管理子菜单
    const roleMenu = await apiClient.post('/menus', {
      company_id: 0,
      parent_id: systemMenu.data.id,
      name: '角色管理',
      icon: 'TeamOutlined',
      path: '/system/roles',
      component: 'system/role/index',
      sort_order: 2,
      is_visible: true,
      permission_key: 'system:role',
      description: '角色管理'
    });
    
    console.log('创建角色管理菜单:', roleMenu.data);
    
    // 创建菜单管理子菜单
    const menuManagement = await apiClient.post('/menus', {
      company_id: 0,
      parent_id: systemMenu.data.id,
      name: '菜单管理',
      icon: 'MenuOutlined',
      path: '/system/menus',
      component: 'system/menu/index',
      sort_order: 3,
      is_visible: true,
      permission_key: 'system:menu',
      description: '菜单管理'
    });
    
    console.log('创建菜单管理菜单:', menuManagement.data);
    
    // 创建权限管理子菜单
    const permissionMenu = await apiClient.post('/menus', {
      company_id: 0,
      parent_id: systemMenu.data.id,
      name: '权限管理',
      icon: 'LockOutlined',
      path: '/system/permissions',
      component: 'system/permission/index',
      sort_order: 4,
      is_visible: true,
      permission_key: 'system:permission',
      description: '权限管理'
    });
    
    console.log('创建权限管理菜单:', permissionMenu.data);
    
    console.log('示例菜单创建完成！');
  } catch (error) {
    console.error('创建示例菜单时出错:', error);
  }
}

// 执行函数
createSampleMenus();