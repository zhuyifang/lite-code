import { Test, TestingModule } from '@nestjs/testing';
import { PermissionGuard } from './permission.guard';
import { PermissionsService } from '../../modules/permissions/permissions.service';
import { ForbiddenException } from '@nestjs/common';
import { Resource, Action } from '../decorators/resource.decorator';

describe('PermissionGuard', () => {
  let guard: PermissionGuard;
  let permissionsService: PermissionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionGuard,
        {
          provide: PermissionsService,
          useValue: {
            findPermissionsByRole: jest.fn(),
          },
        },
      ],
    }).compile();

    guard = module.get<PermissionGuard>(PermissionGuard);
    permissionsService = module.get<PermissionsService>(PermissionsService);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    it('should return true for super admin', async () => {
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            user: {
              company_id: 0,
              role_id: 0,
            },
          }),
        }),
        getHandler: () => {},
      };

      const result = await guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    it('should return true for platform admin with proper permissions', async () => {
      // 创建一个模拟函数并添加元数据
      const mockHandler = () => {};
      Reflect.defineMetadata('resource', 'platform-admin/users', mockHandler);
      Reflect.defineMetadata('action', 'read', mockHandler);
      
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            user: {
              company_id: 0,
              role_id: 1, // 普通平台管理员
            },
          }),
        }),
        getHandler: () => mockHandler,
      };

      jest.spyOn(permissionsService, 'findPermissionsByRole').mockResolvedValue([
        {
          id: 1,
          company_id: 0,
          role_id: 1,
          collection: 'platform-admin/users',
          action: 'read',
        },
      ] as any);

      const result = await guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    it('should throw ForbiddenException for platform admin without proper permissions', async () => {
      // 创建一个模拟函数并添加元数据
      const mockHandler = () => {};
      Reflect.defineMetadata('resource', 'platform-admin/settings', mockHandler);
      Reflect.defineMetadata('action', 'delete', mockHandler);
      
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            user: {
              company_id: 0,
              role_id: 1, // 普通平台管理员
            },
          }),
        }),
        getHandler: () => mockHandler,
      };

      jest.spyOn(permissionsService, 'findPermissionsByRole').mockResolvedValue([
        {
          id: 1,
          company_id: 0,
          role_id: 1,
          collection: 'platform-admin/users',
          action: 'read',
        },
      ] as any);

      await expect(guard.canActivate(mockContext)).rejects.toThrow(ForbiddenException);
    });

    it('should return true when user has permission', async () => {
      // 创建一个模拟函数并添加元数据
      const mockHandler = () => {};
      Reflect.defineMetadata('resource', 'test-resource', mockHandler);
      Reflect.defineMetadata('action', 'get', mockHandler);
      
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            user: {
              company_id: 1,
              role_id: 2,
            },
          }),
        }),
        getHandler: () => mockHandler,
      };

      jest.spyOn(permissionsService, 'findPermissionsByRole').mockResolvedValue([
        {
          id: 1,
          company_id: 1,
          role_id: 2,
          collection: 'test-resource',
          action: 'get',
        },
      ] as any);

      const result = await guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    it('should throw ForbiddenException when user does not have permission', async () => {
      // 创建一个模拟函数并添加元数据
      const mockHandler = () => {};
      Reflect.defineMetadata('resource', 'test-resource', mockHandler);
      Reflect.defineMetadata('action', 'get', mockHandler);
      
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            user: {
              company_id: 1,
              role_id: 2,
            },
          }),
        }),
        getHandler: () => mockHandler,
      };

      jest.spyOn(permissionsService, 'findPermissionsByRole').mockResolvedValue([]);

      await expect(guard.canActivate(mockContext)).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when no user in request', async () => {
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({}),
        }),
        getHandler: () => {},
      };

      await expect(guard.canActivate(mockContext)).rejects.toThrow(ForbiddenException);
    });
  });
});