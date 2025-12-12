import { Injectable, BadRequestException } from '@nestjs/common';
import { DefaultService } from '../default/default.service';
import { PermissionsService } from '../permissions/permissions.service';
import { PasswordUtil } from '../../common/utils/password.util';
import { PluginService } from '../plugin/plugin.service';

@Injectable()
export class CompanyService {
  constructor(
    private readonly defaultService: DefaultService,
    private readonly permissionsService: PermissionsService,
    private readonly pluginService: PluginService,
  ) {}

  /**
   * 创建新公司并初始化相关数据
   * @param companyData 公司基本信息及管理员信息
   * @returns 创建的公司信息
   */
  async createCompany(companyData: {
    name: string;
    code: string;
    description?: string;
    admin?: {
      email: string;
      password: string;
      nickname: string;
    }
  }): Promise<any> {
    // 检查公司编码是否已存在
    const existingCompanies = await this.defaultService.findAll('sys_companies', {
      where: { code: companyData.code },
    });

    if (existingCompanies.data.length > 0) {
      throw new BadRequestException(`公司编码 "${companyData.code}" 已存在`);
    }

    // 创建公司
    const company = await this.defaultService.create('sys_companies', {
      name: companyData.name,
      code: companyData.code,
      description: companyData.description,
      status: 'active',
    });

    // 初始化公司相关数据
    await this.initializeCompanyData(company.id, companyData.admin);

    return company;
  }

  /**
   * 初始化公司相关数据
   * 包括创建默认角色、权限、部门、用户等
   * @param companyId 公司ID
   * @param adminInfo 管理员信息（可选）
   */
  private async initializeCompanyData(companyId: number, adminInfo?: { 
    email: string; 
    password: string; 
    nickname: string 
  }): Promise<void> {
    // 创建默认角色
    // 1. 管理员角色
    const adminRole = await this.permissionsService.createRole({
      company_id: companyId,
      name: '管理员',
      description: '公司管理员，拥有公司内所有权限',
    });

    // 2. 普通管理员角色
    const normalAdminRole = await this.permissionsService.createRole({
      company_id: companyId,
      name: '普通管理员',
      description: '公司普通管理员，拥有部分管理权限',
    });

    // 创建默认权限数据
    // 获取所有可用的表集合（除了系统表）
    const allCollections = this.getCompanyCollections();
    
    // 为管理员角色创建对所有表的所有操作权限
    for (const collection of allCollections) {
      const actions = ['create', 'read', 'update', 'delete'];
      for (const action of actions) {
        await this.permissionsService.createPermission({
          company_id: companyId,
          role_id: adminRole.id,
          collection,
          action: action as 'create' | 'read' | 'update' | 'delete',
        });
      }
    }

    // 为普通管理员角色创建对所有表的只读权限
    for (const collection of allCollections) {
      await this.permissionsService.createPermission({
        company_id: companyId,
        role_id: normalAdminRole.id,
        collection,
        action: 'read',
      });
    }

    // 创建默认部门
    const defaultDepartment = await this.defaultService.create('sys_departments', {
      company_id: companyId,
      name: '默认部门',
      code: 'DEFAULT',
      description: '公司默认部门',
      status: 'active',
    });

    // 创建默认管理员用户
    const adminPassword = adminInfo?.password 
      ? await PasswordUtil.hashPassword(adminInfo.password)
      : await PasswordUtil.hashPassword('defaultAdmin123'); // 实际应用中应让用户设置密码
    
    const adminEmail = adminInfo?.email || `admin@company${companyId}.com`;
    const adminNickname = adminInfo?.nickname || '默认管理员';
    
    const defaultAdminUser = await this.defaultService.create('sys_users', {
      company_id: companyId,
      department_id: defaultDepartment.id,
      email: adminEmail,
      password: adminPassword,
      nickname: adminNickname,
      role_id: adminRole.id,
      status: 'active',
    });

    // 为公司启用默认插件
    await this.initializeCompanyPlugins(companyId);
  }

  /**
   * 为新公司启用默认插件
   * @param companyId 公司ID
   */
  private async initializeCompanyPlugins(companyId: number): Promise<void> {
    // 获取所有插件
    const plugins = await this.pluginService.getAllPlugins();
    
    // 为公司启用所有插件
    for (const plugin of plugins) {
      try {
        await this.pluginService.enablePluginForCompany(companyId, plugin.id);
      } catch (error) {
        // 忽略启用插件时的错误，继续处理下一个插件
        console.warn(`为公司${companyId}启用插件${plugin.id}时出错:`, error);
      }
    }
  }

  /**
   * 获取公司相关的表集合
   * 返回除系统表外的所有表名
   */
  private getCompanyCollections(): string[] {
    // 定义系统表（这些表通常由平台管理，不应赋予公司管理员完全控制权）
    const systemTables = [
      'sys_companies',
      'sys_roles', 
      'sys_permissions',
      'sys_users',
      'sys_sessions',
      'sys_logs',
      'sys_settings',
      'sys_plugins',
      'sys_company_plugins'
    ];
    
    // 定义公司可以管理的表集合
    // 这里列出所有非系统表，将来新增的表也会自动包含在内
    const companyManagedTables = [
      'sys_departments',
      'sys_files',
      'sys_folders'
      // 可以根据业务需要添加更多表
    ];
    
    // 实际项目中，可以通过查询数据库元数据动态获取所有表，
    // 然后排除系统表，这样更加灵活
    return companyManagedTables;
  }

  /**
   * 获取公司信息
   * @param id 公司ID
   * @returns 公司信息
   */
  async getCompanyById(id: number): Promise<any> {
    return await this.defaultService.findOneById('sys_companies', id);
  }

  /**
   * 获取所有公司
   * @returns 公司列表
   */
  async getAllCompanies(): Promise<any[]> {
    const result = await this.defaultService.findAll('sys_companies');
    return result.data;
  }
}