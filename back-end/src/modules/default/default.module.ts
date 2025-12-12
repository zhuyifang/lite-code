import { Module } from '@nestjs/common';
import { DefaultController } from './default.controller';
import { DefaultService } from './default.service';
import { DefaultDataService } from './default-data.service';
import { DefaultValidationService } from './default-validation.service';
import { MetadataService } from '../../common/services/metadata.service';
import { DataScopeGuard } from '../../common/guards/data-scope.guard';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [DefaultController],
  providers: [
    DefaultService,
    DefaultDataService,
    DefaultValidationService,
    MetadataService,
    DataScopeGuard,
  ],
  exports: [
    DefaultService,
    DefaultDataService,
    DefaultValidationService,
  ]
})
export class DefaultModule {}