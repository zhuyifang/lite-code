import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { DefaultService } from '../../modules/default/default.service';
import { PasswordUtil } from '../utils/password.util';

@Injectable()
export class InitService implements OnModuleInit {
  private readonly logger = new Logger(InitService.name);

  constructor(private readonly defaultService: DefaultService) {}

  async onModuleInit() {
    this.logger.log('检查系统初始化状态...');
    const isInitialized = await this.checkInitializationStatus();
    
    if (!isInitialized) {
      this.logger.log('系统未初始化，开始执行初始化脚本...');
      await this.executeInitScript();
    } else {
      this.logger.log('系统已初始化，跳过初始化脚本执行');
    }
  }

  /**
   * 检查系统是否已初始化
   * 通过检查是否存在平台管理公司来判断
   */
  private async checkInitializationStatus(): Promise<boolean> {
    try {
      // 检查是否存在ID为0的平台管理公司
      const result = await this.defaultService.findOneById('sys_companies', 0);
      return !!result;
    } catch (error) {
      // 如果查询出错，认为系统未初始化
      this.logger.log('检查初始化状态时发生错误，假设系统未初始化', error);
      return false;
    }
  }

  /**
   * 执行初始化脚本
   */
  private async executeInitScript(): Promise<void> {
    try {
      this.logger.log('开始执行系统初始化脚本...');
      
      // 创建平台管理公司 (ID=0)
      await this.defaultService.create('sys_companies', {
        id: 0,
        name: 'Platform Administration',
        code: 'PLATFORM_ADMIN',
        description: 'Platform Administration Company',
        status: 'active'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('平台管理公司已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 为平台管理公司创建默认角色
      await this.defaultService.create('sys_roles', {
        id: 0,
        company_id: 0,
        name: 'Super Admin',
        description: 'Platform Super Administrator with full access to all companies'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('超级管理员角色已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 创建平台普通用户角色
      await this.defaultService.create('sys_roles', {
        id: 1,
        company_id: 0,
        name: '普通用户',
        description: '平台普通用户角色，不允许被删除'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('普通用户角色已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 插入默认菜单项 - 系统管理
      await this.defaultService.create('sys_menus', {
        id: 1,
        company_id: 0,
        parent_id: null,
        name: '系统管理',
        icon: 'setting',
        path: '/system',
        component: 'Layout',
        sort_order: 1,
        is_visible: true,
        permission_key: 'system',
        description: '系统管理模块'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('系统管理菜单已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 用户管理菜单
      await this.defaultService.create('sys_menus', {
        id: 2,
        company_id: 0,
        parent_id: 1,
        name: '用户管理',
        icon: 'user',
        path: '/system/users',
        component: 'system/user/index',
        sort_order: 1,
        is_visible: true,
        permission_key: 'system:user',
        description: '用户管理'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('用户管理菜单已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 角色管理菜单
      await this.defaultService.create('sys_menus', {
        id: 3,
        company_id: 0,
        parent_id: 1,
        name: '角色管理',
        icon: 'team',
        path: '/system/roles',
        component: 'system/role/index',
        sort_order: 2,
        is_visible: true,
        permission_key: 'system:role',
        description: '角色管理'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('角色管理菜单已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 菜单管理菜单
      await this.defaultService.create('sys_menus', {
        id: 4,
        company_id: 0,
        parent_id: 1,
        name: '菜单管理',
        icon: 'menu',
        path: '/system/menus',
        component: 'system/menu/index',
        sort_order: 3,
        is_visible: true,
        permission_key: 'system:menu',
        description: '菜单管理'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('菜单管理菜单已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 权限管理菜单
      await this.defaultService.create('sys_menus', {
        id: 5,
        company_id: 0,
        parent_id: 1,
        name: '权限管理',
        icon: 'lock',
        path: '/system/permissions',
        component: 'system/permission/index',
        sort_order: 4,
        is_visible: true,
        permission_key: 'system:permission',
        description: '权限管理'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('权限管理菜单已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 创建平台管理员用户
      const adminPassword = await PasswordUtil.hashPassword('123456');
      await this.defaultService.create('sys_users', {
        id: 0,
        company_id: 0,
        department_id: null,
        email: 'admin@admin.com',
        password: adminPassword,
        nickname: 'Platform Administrator',
        role_id: 0,
        status: 'active'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('管理员用户已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 创建默认插件 - 文件管理
      await this.defaultService.create('sys_plugins', {
        id: 1,
        name: '文件管理',
        code: 'file-management',
        description: '文件上传、下载和管理功能',
        version: '1.0.0',
        status: 'active'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('文件管理插件已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 通知中心插件
      await this.defaultService.create('sys_plugins', {
        id: 2,
        name: '通知中心',
        code: 'notification-center',
        description: '消息通知和提醒功能',
        version: '1.0.0',
        status: 'active'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('通知中心插件已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 报表统计插件
      await this.defaultService.create('sys_plugins', {
        id: 3,
        name: '报表统计',
        code: 'report-analytics',
        description: '数据统计和报表生成功能',
        version: '1.0.0',
        status: 'active'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('报表统计插件已存在，跳过创建');
        } else {
          throw error;
        }
      });

      // 任务调度插件
      await this.defaultService.create('sys_plugins', {
        id: 4,
        name: '任务调度',
        code: 'task-scheduler',
        description: '定时任务和计划任务功能',
        version: '1.0.0',
        status: 'active'
      }).catch(error => {
        if (error.message.includes('duplicate key')) {
          this.logger.log('任务调度插件已存在，跳过创建');
        } else {
          throw error;
        }
      });

      this.logger.log('系统初始化脚本执行完成');
    } catch (error) {
      this.logger.error('执行初始化脚本失败', error);
      throw error;
    }
  }
}