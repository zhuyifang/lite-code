import { Injectable, Logger } from '@nestjs/common';
import { validate, ValidationError } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { MetadataService, FieldInfo } from '../../common/services/metadata.service';

@Injectable()
export class DefaultValidationService {
  private readonly logger = new Logger(DefaultValidationService.name);

  constructor(private readonly metadataService: MetadataService) {}

  /**
   * 验证数据
   * @param tableName 表名
   * @param data 待验证的数据
   */
  async validateData(tableName: string, data: any): Promise<ValidationError[]> {
    try {
      this.logger.log(
        `Validating data for table: ${tableName}`,
        'DynamicValidationService.validateData',
      );

      // 获取表的元数据
      const metadata = await this.metadataService.getTableMetadata(tableName);
      if (!metadata) {
        throw new Error(`Table ${tableName} metadata not found`);
      }

      // 验证字段存在性
      const errors: ValidationError[] = [];
      
      // 检查是否有未知字段
      for (const key in data) {
        const fieldExists = metadata.fields.some((field: FieldInfo) => field.name === key);
        if (!fieldExists) {
          errors.push({
            property: key,
            constraints: {
              unknownField: `Unknown field '${key}' for table '${tableName}'`,
            },
            children: [],
            target: data,
          });
        }
      }

      // 检查必需字段是否提供
      for (const field of metadata.fields) {
        // 如果字段不可为空且没有默认值
        if (!field.nullable && field.defaultValue === null) {
          // 检查数据中是否提供了该字段
          // 只有在没有未知字段错误的情况下才检查必需字段
          const hasUnknownFieldError = errors.some(e => e.constraints?.unknownField);
          if (!hasUnknownFieldError && (data[field.name] === undefined || data[field.name] === null)) {
            errors.push({
              property: field.name,
              constraints: {
                required: `Field '${field.name}' is required for table '${tableName}'`,
              },
              children: [],
              target: data,
            });
          }
        }
        
        // 类型验证
        if (data[field.name] !== undefined && data[field.name] !== null) {
          const value = data[field.name];
          const typeErrors = this.validateFieldType(field, value);
          if (typeErrors.length > 0) {
            errors.push(...typeErrors);
          }
        }
      }

      if (errors.length > 0) {
        this.logger.warn(
          `Validation failed for table: ${tableName}, errors: ${errors.length}`,
          'DynamicValidationService.validateData',
        );
      } else {
        this.logger.log(
          `Validation passed for table: ${tableName}`,
          'DynamicValidationService.validateData',
        );
      }

      return errors;
    } catch (error) {
      this.logger.error(
        `Error validating data for table: ${tableName}`,
        error.stack,
        'DynamicValidationService.validateData',
      );
      throw error;
    }
  }

  /**
   * 验证字段类型
   * @param field 字段信息
   * @param value 字段值
   */
  private validateFieldType(field: FieldInfo, value: any): ValidationError[] {
    const errors: ValidationError[] = [];
    
    switch (field.type) {
      case 'integer':
      case 'bigint':
      case 'smallint':
        if (!Number.isInteger(Number(value))) {
          errors.push({
            property: field.name,
            constraints: {
              type: `Field '${field.name}' must be an integer`,
            },
            children: [],
            target: value,
          });
        }
        break;
        
      case 'numeric':
      case 'decimal':
      case 'real':
      case 'double precision':
        if (isNaN(Number(value))) {
          errors.push({
            property: field.name,
            constraints: {
              type: `Field '${field.name}' must be a number`,
            },
            children: [],
            target: value,
          });
        }
        break;
        
      case 'boolean':
        if (typeof value !== 'boolean' && value !== 'true' && value !== 'false') {
          errors.push({
            property: field.name,
            constraints: {
              type: `Field '${field.name}' must be a boolean`,
            },
            children: [],
            target: value,
          });
        }
        break;
        
      case 'date':
      case 'timestamp':
      case 'timestamp without time zone':
      case 'timestamp with time zone':
        if (!(value instanceof Date) && isNaN(Date.parse(value))) {
          errors.push({
            property: field.name,
            constraints: {
              type: `Field '${field.name}' must be a valid date`,
            },
            children: [],
            target: value,
          });
        }
        break;
        
      default:
        // 其他类型默认接受字符串
        if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
          // 允许数字和布尔值转换为字符串
          errors.push({
            property: field.name,
            constraints: {
              type: `Field '${field.name}' must be a valid string-compatible type`,
            },
            children: [],
            target: value,
          });
        }
    }
    
    return errors;
  }

  /**
   * 清除验证缓存
   * @param tableName 表名（可选，如果不提供则清除所有缓存）
   */
  clearValidationCache(tableName?: string): void {
    this.logger.log(
      tableName
        ? `Cleared validation cache for table: ${tableName}`
        : 'Cleared all validation cache',
      'DynamicValidationService.clearValidationCache',
    );
  }
}