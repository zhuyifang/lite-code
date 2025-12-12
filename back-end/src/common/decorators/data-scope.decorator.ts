import { SetMetadata } from '@nestjs/common';
import { DataScopeOptions } from '../guards/data-scope.guard';

export const DataScope = (options?: DataScopeOptions) => SetMetadata('dataScope', options || {});