import { Controller, Get, Post, Put, Delete } from '@nestjs/common';
import { Resource, Action } from '../../common/decorators';

@Controller('platform-admin')
@Resource('platform-admin')
export class PlatformAdminController {
  
  @Get('users')
  @Action('read')
  getAllUsers() {
    return '获取所有平台用户列表';
  }

  @Post('users')
  @Action('create')
  createUser() {
    return '创建平台用户';
  }

  @Put('users/:id')
  @Action('update')
  updateUser() {
    return '更新平台用户';
  }

  @Delete('users/:id')
  @Action('delete')
  deleteUser() {
    return '删除平台用户';
  }

  @Get('settings')
  @Action('read')
  getSettings() {
    return '获取平台设置';
  }

  @Put('settings')
  @Action('update')
  updateSettings() {
    return '更新平台设置';
  }
}