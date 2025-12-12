import { MenuApi } from './menuApi';

/**
 * 创建示例菜单数据
 */
export async function createSampleMenus() {
  try {
    // 创建系统管理根菜单
    const systemMenu = await MenuApi.createMenu({
      company_id: 0,
      parent_id: undefined,
      name: '系统管理',
      icon: 'SettingOutlined',
      path: '/system',
      component: 'Layout',
      sort_order: 1,
      is_visible: true,
      permission_key: 'system',
      description: '系统管理模块'
    });

    console.log('创建系统管理菜单:', systemMenu);

    // 创建用户管理子菜单
    const userMenu = await MenuApi.createMenu({
      company_id: 0,
      parent_id: systemMenu.id,
      name: '用户管理',
      icon: 'UserOutlined',
      path: '/system/users',
      component: 'system/user/index',
      sort_order: 1,
      is_visible: true,
      permission_key: 'system:user',
      description: '用户管理'
    });

    console.log('创建用户管理菜单:', userMenu);

    // 创建角色管理子菜单
    const roleMenu = await MenuApi.createMenu({
      company_id: 0,
      parent_id: systemMenu.id,
      name: '角色管理',
      icon: 'TeamOutlined',
      path: '/system/roles',
      component: 'system/role/index',
      sort_order: 2,
      is_visible: true,
      permission_key: 'system:role',
      description: '角色管理'
    });

    console.log('创建角色管理菜单:', roleMenu);

    // 创建菜单管理子菜单
    const menuManagement = await MenuApi.createMenu({
      company_id: 0,
      parent_id: systemMenu.id,
      name: '菜单管理',
      icon: 'MenuOutlined',
      path: '/system/menus',
      component: 'system/menu/index',
      sort_order: 3,
      is_visible: true,
      permission_key: 'system:menu',
      description: '菜单管理'
    });

    console.log('创建菜单管理菜单:', menuManagement);

    // 创建权限管理子菜单
    const permissionMenu = await MenuApi.createMenu({
      company_id: 0,
      parent_id: systemMenu.id,
      name: '权限管理',
      icon: 'LockOutlined',
      path: '/system/permissions',
      component: 'system/permission/index',
      sort_order: 4,
      is_visible: true,
      permission_key: 'system:permission',
      description: '权限管理'
    });

    console.log('创建权限管理菜单:', permissionMenu);

    console.log('示例菜单创建完成！');
  } catch (error) {
    console.error('创建示例菜单时出错:', error);
  }
}