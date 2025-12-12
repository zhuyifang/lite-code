import { Module } from '@nestjs/common';
import { SystemController } from './system.controller';
import { SystemService } from './system.service';
import { DefaultModule } from '../default/default.module';
import { MetadataService } from '../../common/services/metadata.service';

@Module({
  imports: [DefaultModule],
  controllers: [SystemController],
  providers: [SystemService, MetadataService],
})
export class SystemModule {}