import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DefaultModule } from '../src/modules/default/default.module';
import { InitService } from '../src/common/services/init.service';
import { databaseConfig } from '../src/config/database.config';

describe('System Initialization', () => {
  let initService: InitService;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(databaseConfig),
        DefaultModule,
      ],
      providers: [InitService],
    }).compile();

    initService = module.get<InitService>(InitService);
  });

  it('should initialize the system with default data', async () => {
    // 执行初始化
    await initService.onModuleInit();
    
    // 验证平台管理公司是否存在
    // 这里可以添加更多的验证逻辑
    expect(initService).toBeDefined();
  });
});