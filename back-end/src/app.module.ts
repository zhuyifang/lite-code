import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DefaultModule } from './modules/default/default.module';
import { AuthModule } from './modules/auth/auth.module';
import { FileModule } from './modules/file/file.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { MenusModule } from './modules/permissions/menus.module';
import { CompanyModule } from './modules/company/company.module';
import { SystemModule } from './modules/system/system.module';
import { PluginModule } from './modules/plugin/plugin.module';
import { PlatformAdminModule } from './modules/platform-admin/platform-admin.module';
import { ExampleModule } from './modules/example/example.module';
import { InitService } from './common/services/init.service';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { PermissionGuard } from './common/guards/permission.guard';
import { DataScopeGuard } from './common/guards/data-scope.guard';
import { databaseConfig } from './config/database.config';

@Module({
  imports: [
    TypeOrmModule.forRoot(databaseConfig),
    DefaultModule,
    AuthModule,
    FileModule,
    PermissionsModule,
    MenusModule,
    CompanyModule,
    SystemModule,
    PluginModule,
    PlatformAdminModule,
    ExampleModule,
  ],
  controllers: [],
  providers: [
    InitService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionGuard,
    },
    {
      provide: APP_GUARD,
      useClass: DataScopeGuard,
    },
  ],
})
export class AppModule {}