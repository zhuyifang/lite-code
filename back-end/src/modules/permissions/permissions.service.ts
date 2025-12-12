import { Injectable, ForbiddenException } from '@nestjs/common';
import { DefaultService } from '../default/default.service';
import { Permission, Role } from './permissions.interface';

@Injectable()
export class PermissionsService {
  private readonly PERMISSION_TABLE = 'sys_permissions';
  private readonly ROLE_TABLE = 'sys_roles';

  constructor(private defaultService: DefaultService) {}

  // 权限相关方法
  async findAllPermissions(): Promise<Permission[]> {
    const result = await this.defaultService.findAll(this.PERMISSION_TABLE);
    return result.data;
  }

  async findOnePermission(id: number): Promise<Permission | undefined> {
    try {
      const permission = await this.defaultService.findOneById(this.PERMISSION_TABLE, id);
      return permission || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async findPermissionsByRole(roleId: number): Promise<Permission[]> {
    const result = await this.defaultService.findAll(this.PERMISSION_TABLE, {
      where: { role_id: roleId }, // 使用下划线命名法匹配数据库字段
    });
    return result.data;
  }

  async createPermission(
    permissionData: Partial<Permission>,
  ): Promise<Permission> {
    return await this.defaultService.create(this.PERMISSION_TABLE, permissionData);
  }

  async updatePermission(
    id: number,
    permissionData: Partial<Permission>,
  ): Promise<Permission | undefined> {
    try {
      const updatedPermission = await this.defaultService.update(
        this.PERMISSION_TABLE,
        id,
        permissionData,
      );
      return updatedPermission || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async removePermission(id: number): Promise<void> {
    await this.defaultService.delete(this.PERMISSION_TABLE, id);
  }

  // 角色相关方法
  async findAllRoles(): Promise<Role[]> {
    const result = await this.defaultService.findAll(this.ROLE_TABLE);
    return result.data;
  }

  async findOneRole(id: number): Promise<Role | undefined> {
    try {
      const role = await this.defaultService.findOneById(this.ROLE_TABLE, id);
      return role || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async findRoleByNameAndCompany(name: string, companyId: number): Promise<Role | undefined> {
    const result = await this.defaultService.findAll(this.ROLE_TABLE, {
      where: { name, company_id: companyId },
    });
    
    if (result.data.length > 0) {
      return result.data[0];
    }
    
    return undefined;
  }

  async createRole(roleData: Partial<Role>): Promise<Role> {
    return await this.defaultService.create(this.ROLE_TABLE, roleData);
  }

  async updateRole(
    id: number,
    roleData: Partial<Role>,
  ): Promise<Role | undefined> {
    try {
      const updatedRole = await this.defaultService.update(
        this.ROLE_TABLE,
        id,
        roleData,
      );
      return updatedRole || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async removeRole(id: number): Promise<void> {
    // 检查是否是特殊角色（如ID为0的超级管理员角色或普通用户角色）
    const role = await this.findOneRole(id);
    if (role && (id === 0 || (role.company_id === 0 && role.name === '普通用户'))) {
      throw new ForbiddenException('不允许删除系统内置角色');
    }
    
    await this.defaultService.delete(this.ROLE_TABLE, id);
  }

  /**
   * 检查角色是否具有特定资源和操作的权限
   * @param roleId 角色ID
   * @param resource 资源名称
   * @param action 操作类型
   * @returns 是否具有权限
   */
  async checkPermission(roleId: number, resource: string, action: string): Promise<boolean> {
    // 超级管理员拥有所有权限
    if (roleId === 0) {
      return true;
    }

    // 获取角色的所有权限
    const permissions = await this.findPermissionsByRole(roleId);
    
    // 检查是否具有对应资源和操作的权限
    return permissions.some(permission => 
      (permission.collection === resource || permission.collection === '*') && 
      (permission.action === action || permission.action === 'read' && ['read', 'create', 'update', 'delete'].includes(action as string))
    );
  }
}