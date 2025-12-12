import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Inject } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DefaultService } from '../../modules/default/default.service';
import { GuardType } from '../decorators/skip-guard.decorator';

export interface DataScopeOptions {
  // 是否需要公司过滤
  companyScoped?: boolean;
  // 是否需要部门过滤
  departmentScoped?: boolean;
  // 允许平台管理员访问所有数据
  allowPlatformAdmin?: boolean;
  // 需要特殊处理的角色ID列表
  exemptRoleIds?: number[];
}

@Injectable()
export class DataScopeGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly defaultService: DefaultService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 检查是否有 @SkipGuards() 装饰器
    const skipGuards = this.reflector.getAllAndOverride<GuardType[]>('skipGuards', [
      context.getHandler(),
      context.getClass(),
    ]) || [];
    
    // 如果指定了跳过数据范围检查，则直接通过
    if (skipGuards.includes(GuardType.DATA_SCOPE) || skipGuards.includes(GuardType.ALL)) {
      return true;
    }
    
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    
    // 如果没有用户信息，拒绝访问
    if (!user) {
      throw new ForbiddenException('用户未认证');
    }
    
    // 获取数据范围选项
    const options = this.reflector.get<DataScopeOptions>('dataScope', context.getHandler()) || {};
    const {
      companyScoped = true,
      departmentScoped = false,
      allowPlatformAdmin = true,
      exemptRoleIds = []
    } = options;
    
    // 超级管理员（company_id=0 且 role_id=0）拥有所有数据访问权限
    if (user.company_id === 0 && user.role_id === 0) {
      // 不修改查询参数，允许访问所有数据
      return true;
    }
    
    // 普通平台管理员（company_id=0 但 role_id!=0）可以访问所有公司数据但需要受权限控制
    if (user.company_id === 0 && user.role_id !== 0) {
      if (allowPlatformAdmin) {
        // 可以根据具体业务需求决定是否添加过滤条件
        return true;
      }
    }
    
    // 免除角色不需要数据范围限制
    if (exemptRoleIds.includes(user.role_id)) {
      return true;
    }
    
    // 公司用户只能访问本公司数据
    // 将过滤条件注入到请求中，供控制器使用
    this.injectScopeFilters(request, user, { companyScoped, departmentScoped });
    
    return true;
  }
  
  private injectScopeFilters(request: any, user: any, options: { companyScoped: boolean; departmentScoped: boolean }): void {
    // 获取原始查询参数
    const originalQuery = request.query || {};
    
    // 创建带范围限制的查询参数
    const scopedQuery: any = {
      ...originalQuery
    };
    
    // 初始化where条件
    scopedQuery.where = {
      ...originalQuery.where
    };
    
    // 如果需要公司范围过滤
    if (options.companyScoped) {
      scopedQuery.where.company_id = user.company_id;
    }
    
    // 如果需要部门范围过滤
    if (options.departmentScoped && user.department_id) {
      scopedQuery.where.department_id = user.department_id;
    }
    
    // 将修改后的查询参数注入到请求中
    request.scopedQuery = scopedQuery;
  }
}