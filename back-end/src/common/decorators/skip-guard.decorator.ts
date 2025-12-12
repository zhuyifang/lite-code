import { SetMetadata } from '@nestjs/common';

export enum GuardType {
  JWT = 'jwt',
  PERMISSION = 'permission',
  DATA_SCOPE = 'data_scope',
  ALL = 'all',
}

export interface SkipGuardOptions {
  // 跳过的守卫类型
  guards?: GuardType | GuardType[];
  // 是否完全跳过所有守卫
  all?: boolean;
}

export const SkipGuards = (options: SkipGuardOptions | GuardType | GuardType[] = {}) => {
  let guardsToSkip: GuardType[] = [];
  
  // 处理不同的参数类型
  if (typeof options === 'string') {
    // 单个 GuardType
    guardsToSkip = [options as GuardType];
  } else if (Array.isArray(options)) {
    // GuardType 数组
    guardsToSkip = options;
  } else if (typeof options === 'object') {
    // SkipGuardOptions 对象
    if (options.all) {
      guardsToSkip = [GuardType.ALL];
    } else if (options.guards) {
      guardsToSkip = Array.isArray(options.guards) ? options.guards : [options.guards];
    }
  }
  
  return SetMetadata('skipGuards', guardsToSkip);
};