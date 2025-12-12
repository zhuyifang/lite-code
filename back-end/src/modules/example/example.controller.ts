import { Controller, Get, Post, Put, Delete, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionGuard } from '../../common/guards/permission.guard';
import { DataScopeGuard } from '../../common/guards/data-scope.guard';
import { Resource, Action, SkipGuards, GuardType } from '../../common/decorators';

@Controller('examples')
@Resource('examples')
export class ExampleController {
  // 完全公开的接口，不需要任何验证
  @Get('public')
  @SkipGuards(GuardType.ALL)
  getPublicData() {
    return { message: '这是完全公开的接口，不需要任何验证' };
  }

  // 需要身份验证，但不需要权限检查和数据范围控制
  @Get('authenticated')
  @SkipGuards([GuardType.PERMISSION, GuardType.DATA_SCOPE])
  getAuthenticatedData() {
    return { message: '只需要身份验证，不需要权限和数据范围控制' };
  }

  // 需要身份验证和权限检查，但不需要数据范围控制
  @Get('permission-only')
  @Action('read')
  @SkipGuards(GuardType.DATA_SCOPE)
  getPermissionOnlyData() {
    return { message: '需要身份验证和权限检查，但不需要数据范围控制' };
  }

  // 需要身份验证和数据范围控制，但不需要权限检查
  @Get('data-scope-only')
  @SkipGuards(GuardType.PERMISSION)
  getDataScopeOnlyData() {
    return { message: '需要身份验证和数据范围控制，但不需要权限检查' };
  }

  // 需要所有检查（默认行为）
  @Get('full-protection')
  @Action('read')
  getFullProtectionData() {
    return { message: '需要身份验证、权限检查和数据范围控制' };
  }
}