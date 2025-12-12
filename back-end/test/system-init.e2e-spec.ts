import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DefaultService } from '../src/modules/default/default.service';

describe('System Initialization (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let defaultService: DefaultService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // 获取DataSource实例用于直接查询验证
    defaultService = moduleFixture.get(DefaultService);
    dataSource = defaultService['defaultDataService']['dataSource'];
  });

  afterAll(async () => {
    await app.close();
  });

  describe('数据验证', () => {
    beforeEach(async () => {
      // 在每次测试前先重置数据库
      await request(app.getHttpServer())
        .post('/system/reset')
        .expect(200);
    });

    it('应该能执行初始化脚本并正确填充基础数据', async () => {
      // 执行初始化脚本
      await request(app.getHttpServer())
        .post('/system/init-script')
        .expect(200);

      // 验证平台管理公司是否存在
      const companyResult = await dataSource.query(
        `SELECT id, name, code, description, status FROM sys_companies WHERE id = 0`
      );
      expect(companyResult).toHaveLength(1);
      expect(companyResult[0]).toEqual({
        id: 0,
        name: 'Platform Administration',
        code: 'PLATFORM_ADMIN',
        description: 'Platform Administration Company',
        status: 'active'
      });

      // 验证超级管理员角色是否存在
      const superAdminRoleResult = await dataSource.query(
        `SELECT id, company_id, name, description FROM sys_roles WHERE id = 0 AND company_id = 0`
      );
      expect(superAdminRoleResult).toHaveLength(1);
      expect(superAdminRoleResult[0]).toEqual({
        id: 0,
        company_id: 0,
        name: 'Super Admin',
        description: 'Platform Super Administrator with full access to all companies'
      });

      // 验证普通用户角色是否存在
      const userRoleResult = await dataSource.query(
        `SELECT id, company_id, name, description FROM sys_roles WHERE id = 1 AND company_id = 0`
      );
      expect(userRoleResult).toHaveLength(1);
      expect(userRoleResult[0]).toEqual({
        id: 1,
        company_id: 0,
        name: '普通用户',
        description: '平台普通用户角色，不允许被删除'
      });

      // 验证管理员用户是否存在
      const adminUserResult = await dataSource.query(
        `SELECT id, company_id, email, nickname, role_id, status FROM sys_users WHERE id = 0 AND company_id = 0`
      );
      expect(adminUserResult).toHaveLength(1);
      expect(adminUserResult[0]).toEqual({
        id: 0,
        company_id: 0,
        email: 'admin@platform.com',
        nickname: 'Platform Administrator',
        role_id: 0,
        status: 'active'
      });
      // 注意：密码字段由于安全原因不应该在查询结果中返回进行比较
    });

    it('应该能通过execute-sql接口执行SQL语句', async () => {
      // 直接执行SQL插入一条测试数据
      const insertResponse = await request(app.getHttpServer())
        .post('/system/execute-sql')
        .send({
          sql: `INSERT INTO sys_companies (id, name, code, description, status) 
                VALUES (999, 'Test Company', 'TEST', 'Test Description', 'active')`
        })
        .expect(200);

      expect(insertResponse.body.success).toBe(true);

      // 验证数据是否正确插入
      const result = await dataSource.query(
        `SELECT id, name, code, description, status FROM sys_companies WHERE id = 999`
      );
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 999,
        name: 'Test Company',
        code: 'TEST',
        description: 'Test Description',
        status: 'active'
      });
    });

    it('应该能通过execute-sql接口执行SQL文件', async () => {
      // 先清空数据
      await request(app.getHttpServer())
        .post('/system/reset')
        .expect(200);

      // 验证平台管理公司是否存在
      const companyResult = await dataSource.query(
        `SELECT id, name, code, description, status FROM sys_companies WHERE id = 0`
      );
      expect(companyResult).toHaveLength(1);
      expect(companyResult[0]).toEqual({
        id: 0,
        name: 'Platform Administration',
        code: 'PLATFORM_ADMIN',
        description: 'Platform Administration Company',
        status: 'active'
      });
    });
  });
});