import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PermissionsService } from '../../modules/permissions/permissions.service';
import { Reflector } from '@nestjs/core';
import { GuardType } from '../decorators/skip-guard.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly permissionsService: PermissionsService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 检查是否有 @SkipGuards() 装饰器
    const skipGuards = this.reflector.getAllAndOverride<GuardType[]>('skipGuards', [
      context.getHandler(),
      context.getClass(),
    ]) || [];
    
    // 如果指定了跳过权限检查，则直接通过
    if (skipGuards.includes(GuardType.PERMISSION) || skipGuards.includes(GuardType.ALL)) {
      return true;
    }
    
    // 获取请求对象
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    
    // 如果没有用户信息，拒绝访问
    if (!user) {
      throw new ForbiddenException('用户未认证');
    }
    
    // 超级管理员（company_id=0 且 role_id=0）拥有所有权限
    if (user.company_id === 0 && user.role_id === 0) {
      return true;
    }
    
    // 获取目标资源和操作
    const handler = context.getHandler();
    const resource = Reflect.getMetadata('resource', handler) || request.route?.path;
    const action = Reflect.getMetadata('action', handler) || request.method.toLowerCase();
    
    // 检查用户是否有相应权限
    const hasPermission = await this.checkPermission(user.role_id, resource, action);
    
    if (!hasPermission) {
      throw new ForbiddenException('权限不足');
    }
    
    return true;
  }
  
  private async checkPermission(roleId: number, resource: string, action: string): Promise<boolean> {
    // 获取角色的所有权限
    const permissions = await this.permissionsService.findPermissionsByRole(roleId);
    
    // 检查是否具有对应资源和操作的权限
    return permissions.some(permission => 
      (permission.collection === resource || permission.collection === '*') && 
      (permission.action === action || permission.action === 'read' && ['read', 'create', 'update', 'delete'].includes(action as string))
    );
  }
}