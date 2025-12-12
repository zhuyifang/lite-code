import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { Permission, Role } from './permissions.interface';

@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  // 权限相关接口
  @Get()
  async getPermissions(): Promise<Permission[]> {
    return await this.permissionsService.findAllPermissions();
  }

  @Get(':id')
  async getPermissionById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Permission> {
    const permission = await this.permissionsService.findOnePermission(id);
    if (!permission) {
      throw new NotFoundException(`权限ID ${id} 不存在`);
    }
    return permission;
  }

  @Get('role/:roleId')
  async getPermissionsByRole(
    @Param('roleId', ParseIntPipe) roleId: number,
  ): Promise<Permission[]> {
    return await this.permissionsService.findPermissionsByRole(roleId);
  }

  @Post()
  async createPermission(
    @Body() permissionData: Partial<Permission>,
  ): Promise<Permission> {
    return await this.permissionsService.createPermission(permissionData);
  }

  @Patch(':id')
  async updatePermission(
    @Param('id', ParseIntPipe) id: number,
    @Body() permissionData: Partial<Permission>,
  ): Promise<Permission> {
    const permission = await this.permissionsService.updatePermission(
      id,
      permissionData,
    );
    if (!permission) {
      throw new NotFoundException(`权限ID ${id} 不存在`);
    }
    return permission;
  }

  @Delete(':id')
  async deletePermission(@Param('id', ParseIntPipe) id: number): Promise<void> {
    // 检查权限是否存在
    const permission = await this.permissionsService.findOnePermission(id);
    if (!permission) {
      throw new NotFoundException(`权限ID ${id} 不存在`);
    }

    return await this.permissionsService.removePermission(id);
  }

  // 角色相关接口
  @Get('roles')
  async getRoles(): Promise<Role[]> {
    return await this.permissionsService.findAllRoles();
  }

  @Get('roles/:id')
  async getRoleById(@Param('id', ParseIntPipe) id: number): Promise<Role> {
    const role = await this.permissionsService.findOneRole(id);
    if (!role) {
      throw new NotFoundException(`角色ID ${id} 不存在`);
    }
    return role;
  }

  @Post('roles')
  async createRole(@Body() roleData: Partial<Role>): Promise<Role> {
    // 检查是否已存在同名角色
    if (!roleData.name) {
      throw new BadRequestException('角色名称是必需的');
    }

    const existingRole = roleData.company_id 
      ? await this.permissionsService.findRoleByNameAndCompany(
          roleData.name,
          roleData.company_id,
        )
      : undefined;
    if (existingRole) {
      throw new BadRequestException(`角色名称 "${roleData.name}" 在该公司下已存在`);
    }

    return await this.permissionsService.createRole(roleData);
  }

  @Patch('roles/:id')
  async updateRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() roleData: Partial<Role>,
  ): Promise<Role> {
    const role = await this.permissionsService.updateRole(id, roleData);
    if (!role) {
      throw new NotFoundException(`角色ID ${id} 不存在`);
    }
    return role;
  }

  @Delete('roles/:id')
  async deleteRole(@Param('id', ParseIntPipe) id: number): Promise<void> {
    // 检查角色是否存在
    const role = await this.permissionsService.findOneRole(id);
    if (!role) {
      throw new NotFoundException(`角色ID ${id} 不存在`);
    }

    return await this.permissionsService.removeRole(id);
  }
}