import { Module } from '@nestjs/common';
import { CompanyController } from './company.controller';
import { CompanyService } from './company.service';
import { DefaultModule } from '../default/default.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { PluginModule } from '../plugin/plugin.module';

@Module({
  imports: [DefaultModule, PermissionsModule, PluginModule],
  controllers: [CompanyController],
  providers: [CompanyService],
})
export class CompanyModule {}