import { Test, TestingModule } from '@nestjs/testing';
import { PlatformAdminController } from './platform-admin.controller';
import { PermissionsModule } from '../permissions/permissions.module';
import { DefaultModule } from '../default/default.module';

describe('PlatformAdminController', () => {
  let controller: PlatformAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [DefaultModule, PermissionsModule],
      controllers: [PlatformAdminController],
    }).compile();

    controller = module.get<PlatformAdminController>(PlatformAdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return users list', () => {
    expect(controller.getAllUsers()).toBe('获取所有平台用户列表');
  });

  it('should create user', () => {
    expect(controller.createUser()).toBe('创建平台用户');
  });

  it('should update user', () => {
    expect(controller.updateUser()).toBe('更新平台用户');
  });

  it('should delete user', () => {
    expect(controller.deleteUser()).toBe('删除平台用户');
  });

  it('should get settings', () => {
    expect(controller.getSettings()).toBe('获取平台设置');
  });

  it('should update settings', () => {
    expect(controller.updateSettings()).toBe('更新平台设置');
  });
});