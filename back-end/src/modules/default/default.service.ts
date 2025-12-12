import { Injectable, Logger } from '@nestjs/common';
import { DefaultDataService } from './default-data.service';
import { MetadataService } from '../../common/services/metadata.service';
import { DefaultValidationService } from './default-validation.service';

@Injectable()
export class DefaultService {
  private readonly logger = new Logger(DefaultService.name);

  constructor(
    private readonly defaultDataService: DefaultDataService,
    private readonly metadataService: MetadataService,
    private readonly validationService: DefaultValidationService,
  ) {}

  /**
   * 查询指定表的所有记录
   * @param table 表名
   * @param options 查询选项
   */
  async findAll(table: string, options?: any) {
    return this.defaultDataService.find(table, options);
  }

  /**
   * 根据ID查询指定表的单条记录
   * @param table 表名
   * @param id 记录ID
   * @param options 查询选项
   */
  async findOneById(table: string, id: number, options?: any) {
    return this.defaultDataService.findById(table, id, options);
  }

  /**
   * 在指定表中创建新记录
   * @param table 表名
   * @param data 要创建的数据
   */
  async create(table: string, data: Record<string, any>) {
    // 验证数据
    const errors = await this.validationService.validateData(table, data);
    if (errors.length > 0) {
      this.logger.warn(
        `Validation failed for table: ${table}, errors: ${JSON.stringify(errors)}`,
        'DefaultService.create',
      );
      throw new Error(`Validation failed: ${JSON.stringify(errors)}`);
    }
    
    return this.defaultDataService.create(table, data);
  }

  /**
   * 更新指定表中的记录
   * @param table 表名
   * @param id 记录ID
   * @param data 要更新的数据
   */
  async update(table: string, id: number, data: Record<string, any>) {
    // 验证数据
    const errors = await this.validationService.validateData(table, data);
    if (errors.length > 0) {
      this.logger.warn(
        `Validation failed for table: ${table}, errors: ${JSON.stringify(errors)}`,
        'DefaultService.update',
      );
      throw new Error(`Validation failed: ${JSON.stringify(errors)}`);
    }
    
    return this.defaultDataService.update(table, id, data);
  }

  /**
   * 删除指定表中的记录
   * @param table 表名
   * @param id 记录ID
   */
  async delete(table: string, id: number) {
    return this.defaultDataService.delete(table, id);
  }

  /**
   * 刷新元数据缓存
   */
  async refreshMetadata() {
    return this.metadataService.refreshMetadata();
  }
}