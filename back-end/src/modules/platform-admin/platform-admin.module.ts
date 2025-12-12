import { Module } from '@nestjs/common';
import { PlatformAdminController } from './platform-admin.controller';
import { DefaultModule } from '../default/default.module';
import { PermissionsModule } from '../permissions/permissions.module';

@Module({
  imports: [DefaultModule, PermissionsModule],
  controllers: [PlatformAdminController],
})
export class PlatformAdminModule {}