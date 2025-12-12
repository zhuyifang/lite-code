import { Injectable, Logger } from '@nestjs/common';
import { DataSource, SelectQueryBuilder } from 'typeorm';
import { MetadataService, TableMetadata } from '../../common/services/metadata.service';
import { parseFields, findForeignKey, extractNestedFields, hasDeepNesting } from '../../common/utils/query-utils';

@Injectable()
export class DefaultDataService {
  private readonly logger = new Logger(DefaultDataService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly metadataService: MetadataService,
  ) {}

  /**
   * 动态查询数据
   * @param tableName 表名
   * @param options 查询选项
   */
  async find(
    tableName: string,
    options?: {
      page?: number;
      limit?: number;
      where?: Record<string, any>;
      order?: Record<string, 'ASC' | 'DESC'>;
      fields?: string[]; // 添加字段选项
    },
  ) {
    try {
      this.logger.log(`Attempting to find data in table: ${tableName}`, 'DefaultDataService.find');
      
      // 检查表是否存在
      const metadata = await this.metadataService.getTableMetadata(tableName);
      this.logger.log(`Metadata result for table ${tableName}: ${metadata ? 'found' : 'not found'}`, 'DefaultDataService.find');
      
      if (!metadata) {
        const errorMsg = `Table ${tableName} not found`;
        this.logger.error(errorMsg);
        throw new Error(errorMsg);
      }

      this.logger.log(
        `Finding data from table: ${tableName}`,
        'DefaultDataService.find',
      );

      // 初始化查询构建器
      let queryBuilder: SelectQueryBuilder<any> = this.dataSource
        .createQueryBuilder()
        .select()
        .from(tableName, tableName);  // 使用表名作为别名

      // 处理字段选择
      if (options?.fields && options.fields.length > 0) {
        // 解析字段参数
        const parsedFields = parseFields(options.fields);
        
        // 处理基础字段
        if (parsedFields.baseFields.length > 0 && !parsedFields.baseFields.includes('*')) {
          // 清除默认的选择所有字段
          queryBuilder = this.dataSource
            .createQueryBuilder()
            .from(tableName, tableName);  // 使用表名作为别名
          
          // 添加指定的字段
          parsedFields.baseFields.forEach(field => {
            // 检查字段是否存在
            const fieldExists = metadata.fields.some(f => f.name === field);
            if (fieldExists) {
              queryBuilder.addSelect(`${tableName}.${field}`, field);
            } else {
              this.logger.warn(
                `Field ${field} does not exist in table ${tableName}`,
                'DefaultDataService.find',
              );
            }
          });
        }
        
        // 处理关联字段 - 添加JOIN
        for (const fieldName in parsedFields.relatedFields) {
          const relatedField = parsedFields.relatedFields[fieldName];
          
          // 查找外键信息
          const foreignKey = findForeignKey(metadata, fieldName);
          
          this.logger.log(`Processing related field: ${fieldName}, foreign key: ${JSON.stringify(foreignKey)}`, 'DefaultDataService.find');
          
          if (!foreignKey) {
            this.logger.warn(`Foreign key not found for field: ${fieldName}`, 'DefaultDataService.find');
            continue;
          }
          
          const relatedTableName = foreignKey.foreign_table_name;
          const actualFieldName = foreignKey.column_name; // 物理列名，如 role_id
          
          // 添加JOIN子句
          const joinAlias = `${tableName}_${fieldName}`; // 例如: sys_users_role
          queryBuilder.leftJoin(relatedTableName, joinAlias, `${tableName}.${actualFieldName} = ${joinAlias}.id`);
          
          // 获取关联表的元数据
          const relatedMetadata = await this.metadataService.getTableMetadata(relatedTableName);
          if (!relatedMetadata) {
            this.logger.warn(`Metadata not found for related table: ${relatedTableName}`, 'DefaultDataService.find');
            continue;
          }
          
          // 处理关联表字段
          if (relatedField.fields.includes('*')) {
            // 选择所有字段
            relatedMetadata.fields.forEach(field => {
              queryBuilder.addSelect(`${joinAlias}.${field.name}`, `${fieldName}.${field.name}`);
            });
          } else if (relatedField.fields.length > 0) {
            // 选择特定字段
            relatedField.fields.forEach(field => {
              const fieldExists = relatedMetadata.fields.some(f => f.name === field);
              if (fieldExists) {
                queryBuilder.addSelect(`${joinAlias}.${field}`, `${fieldName}.${field}`);
              } else {
                this.logger.warn(
                  `Field ${field} does not exist in table ${relatedTableName}`,
                  'DefaultDataService.find',
                );
              }
            });
          }
        }
      }

      // 应用过滤条件
      if (options?.where && Object.keys(options.where).length > 0) {
        Object.entries(options.where).forEach(([key, value], index) => {
          // 检查字段是否存在
          const fieldExists = metadata.fields.some((field) => field.name === key);
          if (fieldExists) {
            queryBuilder.andWhere(`${tableName}.${key} = :${key}${index}`, { [`${key}${index}`]: value });
          } else {
            this.logger.warn(
              `Field ${key} does not exist in table ${tableName}`,
              'DefaultDataService.find',
              );
          }
        });
      }

      // 应用排序
      if (options?.order && Object.keys(options.order).length > 0) {
        Object.entries(options.order).forEach(([key, value]) => {
          // 检查字段是否存在
          const fieldExists = metadata.fields.some((field) => field.name === key);
          if (fieldExists) {
            queryBuilder.addOrderBy(`${tableName}.${key}`, value);
          } else {
            this.logger.warn(
              `Field ${key} does not exist in table ${tableName}`,
              'DefaultDataService.find',
            );
          }
        });
      }

      // 克隆查询构建器用于计数
      const countQueryBuilder = queryBuilder.clone();
      
      this.logger.log(`Executing count query`, 'DefaultDataService.find');
      this.logger.log(countQueryBuilder.getSql())
      // 修复TypeORM别名问题：使用自定义计数查询而不是克隆的查询构建器
      let total = 0;
      try {
        // 创建一个新的查询构建器用于计数，避免别名冲突问题
        const countQb = this.dataSource.createQueryBuilder()
          .select(`COUNT(*)`, 'count')
          .from(tableName, 'count_table');
        
        // 应用相同的WHERE条件到计数查询
        if (options?.where && Object.keys(options.where).length > 0) {
          Object.entries(options.where).forEach(([key, value], index) => {
            // 检查字段是否存在
            const fieldExists = metadata.fields.some((field) => field.name === key);
            if (fieldExists) {
              countQb.andWhere(`count_table.${key} = :${key}${index}`, { [`${key}${index}`]: value });
            }
          });
        }
        
        const countResult = await countQb.getRawOne();
        total = parseInt(countResult.count, 10);
      } catch (countError) {
        this.logger.warn(`Failed to execute count query, using 0 as default: ${countError.message}`, 'DefaultDataService.find');
        total = 0;
      }

      // 应用分页
      if (options?.page && options?.limit) {
        queryBuilder
          .skip((options.page - 1) * options.limit)
          .take(options.limit);
      }

      this.logger.log(`Executing query: ${queryBuilder.getQuery()} with params: ${JSON.stringify(queryBuilder.getParameters())}`, 'DefaultDataService.find');
      const rawData = await queryBuilder.getRawMany();
      
      // 转换扁平化的结果为嵌套结构
      let data = this.transformFlatResult(rawData, options?.fields || [], tableName);

      // 移除对 processRelatedFields 的调用，因为我们已经在主查询中处理了关联数据
      // data = await this.processRelatedFields(data, tableName, options.fields);

      this.logger.log(
        `Found ${data.length} records from table: ${tableName}`,
        'DefaultDataService.find',
      );

      return {
        data,
        total,
        page: options?.page || 1,
        limit: options?.limit || total,
      };
    } catch (error: any) {
      this.logger.error(
        `Error finding data from table: ${tableName}`,
        error.stack,
        'DefaultDataService.find',
      );
      throw error;
    }
  }

  /**
   * 处理关联字段
   * @param data 基础数据
   * @param tableName 表名
   * @param fields 字段列表
   */
  private async processRelatedFields(
    data: any[],
    tableName: string,
    fields: string[]
  ): Promise<any[]> {
    this.logger.log(`processRelatedFields called with tableName: ${tableName}, fields: ${fields.join(',')}`, 'DefaultDataService.processRelatedFields');
    this.logger.log(`Input data: ${JSON.stringify(data)}`, 'DefaultDataService.processRelatedFields');
    
    if (data.length === 0) {
      return data;
    }
    
    // 获取关联字段（包含点的字段）
    const relatedFields = fields.filter(field => field.includes('.'));
    this.logger.log(`Related fields: ${JSON.stringify(relatedFields)}`, 'DefaultDataService.processRelatedFields');

    if (relatedFields.length === 0) {
      return data;
    }

    // 获取表元数据
    const metadata = await this.metadataService.getTableMetadata(tableName);
    if (!metadata) {
      return data;
    }

    // 解析字段参数
    const parsedFields = parseFields(fields);
    this.logger.log(`Parsed fields: ${JSON.stringify(parsedFields)}`, 'DefaultDataService.processRelatedFields');

    // 处理每个关联字段
    for (const fieldName in parsedFields.relatedFields) {
      const relatedField = parsedFields.relatedFields[fieldName];
      
      // 查找外键信息
      const foreignKey = findForeignKey(metadata, fieldName);
      
      this.logger.log(`Looking for foreign key. FieldName: ${fieldName}, ForeignKeys: ${JSON.stringify(metadata.foreignKeys)}`, 'DefaultDataService.processRelatedFields');
      if (!foreignKey) {
        this.logger.warn(`Foreign key not found for field: ${fieldName}`, 'DefaultDataService.processRelatedFields');
        continue;
      }
      this.logger.log(`Found foreign key: ${JSON.stringify(foreignKey)}`, 'DefaultDataService.processRelatedFields');
      
      const relatedTableName = foreignKey.foreign_table_name;
      const relatedColumnName = foreignKey.foreign_column_name;
      // 使用实际的数据库字段名
      const actualFieldName = foreignKey.column_name;

      // 获取关联表的主键
      const relatedMetadata = await this.metadataService.getTableMetadata(relatedTableName);
      if (!relatedMetadata) {
        this.logger.warn(`Metadata not found for related table: ${relatedTableName}`, 'DefaultDataService.processRelatedFields');
        continue;
      }

      const relatedPrimaryKey = relatedMetadata.primaryKey[0] || 'id';

      // 获取所有需要查询的关联ID
      this.logger.log(`Data items: ${JSON.stringify(data)}, actualFieldName: ${actualFieldName}`, 'DefaultDataService.processRelatedFields');
      const ids = data
        .map(item => item[actualFieldName])  // 使用实际字段名
        .filter(id => id !== null && id !== undefined);
      this.logger.log(`Collected IDs: ${JSON.stringify(ids)}`, 'DefaultDataService.processRelatedFields');

      if (ids.length === 0) {
        this.logger.log(`No IDs collected, continuing`, 'DefaultDataService.processRelatedFields');
        continue;
      }

      // 查询关联数据
      try {
        // 使用 QueryBuilder 查询关联数据
        let relatedQueryBuilder = this.dataSource
          .createQueryBuilder()
          .select()
          .from(relatedTableName, relatedTableName);  // 使用表名作为别名
          
        // 如果指定了具体字段，则只选择这些字段
        if (relatedField.fields.length > 0 && !relatedField.fields.includes('*')) {
          relatedQueryBuilder = this.dataSource
            .createQueryBuilder()
            .from(relatedTableName, relatedTableName);  // 使用表名作为别名
            
          relatedField.fields.forEach(field => {
            const fieldExists = relatedMetadata.fields.some(f => f.name === field);
            if (fieldExists) {
              relatedQueryBuilder.addSelect(`${relatedTableName}.${field}`, field);
            } else {
              this.logger.warn(
                `Field ${field} does not exist in table ${relatedTableName}`,
                'DefaultDataService.processRelatedFields',
              );
            }
          });
        }
        
        relatedQueryBuilder.where(`${relatedTableName}.${relatedPrimaryKey} IN (:...ids)`, { ids });
          
        this.logger.log(`Executing related query: ${relatedQueryBuilder.getQuery()} with params: ${JSON.stringify({ ids })}`, 'DefaultDataService.processRelatedFields');
        var relatedData = await relatedQueryBuilder.getRawMany();
        this.logger.log(`Related data result: ${JSON.stringify(relatedData)}`, 'DefaultDataService.processRelatedFields');
      } catch (error) {
        this.logger.error(`Error querying related data: ${error.message}`, error.stack, 'DefaultDataService.processRelatedFields');
        throw error;
      }

      // 如果还有更深层次的关联字段（如 role.*.*），递归处理
      if (hasDeepNesting(relatedField)) {
        // 构造新的字段列表用于递归调用
        const nestedFields: string[] = [];
        for (const nestedFieldName in relatedField.nested) {
          const nestedField = relatedField.nested[nestedFieldName];
          if (nestedField.fields.includes('*')) {
            nestedFields.push(`${nestedFieldName}.*`);
          } else {
            nestedField.fields.forEach((f: string) => nestedFields.push(`${nestedFieldName}.${f}`));
          }
          
          // 处理更深的嵌套
          this.buildNestedFieldList(nestedField.nested, nestedFieldName, nestedFields);
        }
        
        this.logger.log(`Processing deep nesting with fields: ${nestedFields.join(',')}`, 'DefaultDataService.processRelatedFields');
        await this.processRelatedFields(relatedData, relatedTableName, nestedFields);
      }

      // 创建关联数据映射
      const relatedMap = new Map();
      relatedData.forEach(item => {
        relatedMap.set(item[relatedPrimaryKey], item);
      });

      // 将关联数据附加到主数据中
      data.forEach(item => {
        const relatedId = item[actualFieldName];  // 使用实际字段名
        if (relatedId !== null && relatedId !== undefined) {
          // 将关联数据放到用户指定的字段名下（role），而不是实际的数据库字段名（role_id）
          item[fieldName] = relatedMap.get(relatedId) || null;
        }
      });
    }

    return data;
  }

  /**
   * 构建嵌套字段列表
   * @param nested 嵌套字段对象
   * @param prefix 前缀
   * @param result 结果数组
   */
  private buildNestedFieldList(
    nested: Record<string, any>,
    prefix: string,
    result: string[]
  ): void {
    for (const key in nested) {
      const field = nested[key];
      const fieldPath = `${prefix}.${key}`;
      
      if (field.fields.includes('*')) {
        result.push(`${fieldPath}.*`);
      } else {
        field.fields.forEach((f: string) => result.push(`${fieldPath}.${f}`));
      }
      
      // 递归处理更深层
      if (Object.keys(field.nested).length > 0) {
        this.buildNestedFieldList(field.nested, fieldPath, result);
      }
    }
  }

  /**
   * 转换扁平化的查询结果为嵌套结构
   * @param rawData 扁平化的查询结果
   * @param fields 字段列表
   * @param tableName 主表名
   * @returns 转换后的嵌套结构数据
   */
  private transformFlatResult(rawData: any[], fields: string[], tableName: string): any[] {
    // 解析字段参数
    const parsedFields = parseFields(fields);
    
    return rawData.map(row => {
      const result: any = {};
      
      // 处理基础字段
      if (parsedFields.baseFields.includes('*')) {
        // 如果选择了所有字段，复制所有不包含点的字段
        Object.keys(row).forEach(key => {
          if (!key.includes('.')) {
            result[key] = row[key];
          }
        });
      } else {
        // 只复制指定的基础字段
        parsedFields.baseFields.forEach(field => {
          result[field] = row[field];
        });
      }
      
      // 处理关联字段
      for (const fieldName in parsedFields.relatedFields) {
        const relatedField = parsedFields.relatedFields[fieldName];
        result[fieldName] = {};
        
        // 处理关联表的所有字段
        if (relatedField.fields.includes('*')) {
          // 复制所有关联字段
          Object.keys(row).forEach(key => {
            if (key.startsWith(`${fieldName}.`)) {
              const subKey = key.substring(fieldName.length + 1);
              result[fieldName][subKey] = row[key];
            }
          });
        } else {
          // 只复制指定的关联字段
          relatedField.fields.forEach(field => {
            const key = `${fieldName}.${field}`;
            result[fieldName][field] = row[key];
          });
        }
        
        // 如果关联对象为空，则设为null
        if (Object.keys(result[fieldName]).length === 0) {
          result[fieldName] = null;
        }
      }
      
      return result;
    });
  }

  /**
   * 动态查询单条数据
   * @param tableName 表名
   * @param id 记录ID
   * @param options 查询选项
   */
  async findById(
    tableName: string, 
    id: number,
    options?: {
      fields?: string[]; // 添加字段选项
    }
  ) {
    try {
      this.logger.log(`Attempting to find record by ID ${id} in table: ${tableName}`, 'DefaultDataService.findById');
      
      // 检查表是否存在
      const metadata = await this.metadataService.getTableMetadata(tableName);
      this.logger.log(`Metadata result for table ${tableName}: ${metadata ? 'found' : 'not found'}`, 'DefaultDataService.findById');
      
      if (!metadata) {
        const errorMsg = `Table ${tableName} not found`;
        this.logger.error(errorMsg);
        throw new Error(errorMsg);
      }

      this.logger.log(
        `Finding record by ID ${id} from table: ${tableName}`,
        'DefaultDataService.findById',
      );

      // 创建查询构建器
      let queryBuilder: SelectQueryBuilder<any> = this.dataSource
        .createQueryBuilder()
        .select()
        .from(tableName, tableName);  // 使用表名作为别名

      // 处理字段选择
      if (options?.fields && options.fields.length > 0) {
        // 解析字段参数
        const parsedFields = parseFields(options.fields);
        
        // 处理基础字段
        if (parsedFields.baseFields.length > 0 && !parsedFields.baseFields.includes('*')) {
          // 清除默认的选择所有字段
          queryBuilder = this.dataSource
            .createQueryBuilder()
            .from(tableName, tableName);  // 使用表名作为别名
          
          // 添加指定的字段
          parsedFields.baseFields.forEach(field => {
            // 检查字段是否存在
            const fieldExists = metadata.fields.some(f => f.name === field);
            if (fieldExists) {
              queryBuilder.addSelect(`${tableName}.${field}`, field);
            } else {
              this.logger.warn(
                `Field ${field} does not exist in table ${tableName}`,
                'DefaultDataService.findById',
              );
            }
          });
        }
        
        // 处理关联字段 - 添加JOIN
        for (const fieldName in parsedFields.relatedFields) {
          const relatedField = parsedFields.relatedFields[fieldName];
          
          // 查找外键信息
          const foreignKey = findForeignKey(metadata, fieldName);
          
          this.logger.log(`Processing related field in findById: ${fieldName}, foreign key: ${JSON.stringify(foreignKey)}`, 'DefaultDataService.findById');
          
          if (!foreignKey) {
            this.logger.warn(`Foreign key not found for field: ${fieldName}`, 'DefaultDataService.findById');
            continue;
          }
          
          const relatedTableName = foreignKey.foreign_table_name;
          const actualFieldName = foreignKey.column_name; // 物理列名，如 role_id
          
          // 添加JOIN子句
          const joinAlias = `${tableName}_${fieldName}`; // 例如: sys_users_role
          queryBuilder.leftJoin(relatedTableName, joinAlias, `${tableName}.${actualFieldName} = ${joinAlias}.id`);
          
          // 获取关联表的元数据
          const relatedMetadata = await this.metadataService.getTableMetadata(relatedTableName);
          if (!relatedMetadata) {
            this.logger.warn(`Metadata not found for related table: ${relatedTableName}`, 'DefaultDataService.findById');
            continue;
          }
          
          // 处理关联表字段
          if (relatedField.fields.includes('*')) {
            // 选择所有字段
            relatedMetadata.fields.forEach(field => {
              queryBuilder.addSelect(`${joinAlias}.${field.name}`, `${fieldName}.${field.name}`);
            });
          } else if (relatedField.fields.length > 0) {
            // 选择特定字段
            relatedField.fields.forEach(field => {
              const fieldExists = relatedMetadata.fields.some(f => f.name === field);
              if (fieldExists) {
                queryBuilder.addSelect(`${joinAlias}.${field}`, `${fieldName}.${field}`);
              } else {
                this.logger.warn(
                  `Field ${field} does not exist in table ${relatedTableName}`,
                  'DefaultDataService.findById',
                );
              }
            });
          }
        }
      }

      // 添加主键条件
      const primaryKeyName = metadata.primaryKey[0] || 'id';
      queryBuilder.andWhere(`${tableName}.${primaryKeyName} = :id`, { id });

      this.logger.log(`Executing query: ${queryBuilder.getQuery()} with params: ${JSON.stringify(queryBuilder.getParameters())}`, 'DefaultDataService.findById');
      const rawResult = await queryBuilder.getRawOne();

      if (rawResult) {
        // 转换扁平化的结果为嵌套结构
        const result = this.transformFlatResult([rawResult], options?.fields || [], tableName)[0];
        
        this.logger.log(
          `Found record by ID ${id} from table: ${tableName}`,
          'DefaultDataService.findById',
        );
        return result;
      } else {
        this.logger.warn(
          `Record not found by ID ${id} from table: ${tableName}`,
          'DefaultDataService.findById',
        );
        return null;
      }
    } catch (error: any) {
      this.logger.error(
        `Error finding record by ID ${id} from table: ${tableName}`,
        error.stack,
        'DefaultDataService.findById',
      );
      throw error;
    }
  }

  /**
   * 动态创建数据
   * @param tableName 表名
   * @param data 数据
   */
  async create(tableName: string, data: Record<string, any>) {
    this.logger.log(`Starting create operation for table: ${tableName}`, 'DefaultDataService.create');
    
    // 检查表是否存在
    const metadata = await this.metadataService.getTableMetadata(tableName);
    this.logger.log(`Metadata check result for ${tableName}: ${metadata ? 'found' : 'not found'}`, 'DefaultDataService.create');
    
    if (!metadata) {
      const errorMsg = `Table ${tableName} not found`;
      this.logger.error(errorMsg);
      throw new Error(errorMsg);
    }

    this.logger.log(
      `Creating record in table: ${tableName}`,
      'DefaultDataService.create',
    );
    this.logger.log(`Data to insert: ${JSON.stringify(data)}`, 'DefaultDataService.create');

    try {
      // 验证字段
      for (const key in data) {
        const fieldExists = metadata.fields.some((field) => field.name === key);
        if (!fieldExists) {
          this.logger.warn(
            `Field ${key} does not exist in table ${tableName}`,
            'DefaultDataService.create',
          );
        }
      }

      // 使用 QueryBuilder 执行插入操作
      const queryBuilder = this.dataSource
        .createQueryBuilder()
        .insert()
        .into(tableName) // 移除了错误的 'entity' 参数
        .values(data);
      
      this.logger.log(`Executing query: ${queryBuilder.getQuery()} with params: ${JSON.stringify(queryBuilder.getParameters())}`, 'DefaultDataService.create');
      const result = await queryBuilder.execute();
      
      const savedEntity: any = result.generatedMaps[0];
      // 如果generatedMaps为空或undefined，尝试从identifiers获取ID
      if ((!savedEntity || Object.keys(savedEntity).length === 0) && result.identifiers && result.identifiers.length > 0) {
        const entityWithId = { ...data, ...result.identifiers[0] };
        this.logger.log(
          `Created record ID ${entityWithId.id} in table: ${tableName}`,
          'DefaultDataService.create',
        );
        return entityWithId;
      }
      
      // 如果上面的方法都不行，执行单独的查询来获取创建的实体
      if (!savedEntity || Object.keys(savedEntity).length === 0) {
        // 获取主键名称
        const primaryKey = metadata.primaryKey[0] || 'id';
        
        // 构建查询语句获取刚创建的记录
        const selectQueryBuilder = this.dataSource
          .createQueryBuilder()
          .select()
          .from(tableName, tableName)
          .orderBy(`${tableName}.${primaryKey}`, 'DESC')
          .limit(1);
          
        const createdEntity = await selectQueryBuilder.getRawOne();
        
        this.logger.log(
          `Created record ID ${createdEntity.id} in table: ${tableName}`,
          'DefaultDataService.create',
        );
        
        return createdEntity;
      }

      this.logger.log(
        `Created record ID ${savedEntity?.id} in table: ${tableName}`,
        'DefaultDataService.create',
      );

      return savedEntity;
    } catch (error: any) {
      this.logger.error(
        `Error creating record in table: ${tableName}`,
        error.stack,
        'DefaultDataService.create',
      );

      throw error;
    }
  }

  /**
   * 动态更新数据
   * @param tableName 表名
   * @param id 记录ID
   * @param data 更新数据
   */
  async update(tableName: string, id: number, data: Record<string, any>) {
    this.logger.log(`Starting update operation for table: ${tableName}, id: ${id}`, 'DefaultDataService.update');
    
    // 检查表是否存在
    const metadata = await this.metadataService.getTableMetadata(tableName);
    this.logger.log(`Metadata check result for ${tableName}: ${metadata ? 'found' : 'not found'}`, 'DefaultDataService.update');
    
    if (!metadata) {
      const errorMsg = `Table ${tableName} not found`;
      this.logger.error(errorMsg);
      throw new Error(errorMsg);
    }

    this.logger.log(
      `Updating record ID ${id} in table: ${tableName}`,
      'DefaultDataService.update',
    );
    this.logger.log(`Data to update: ${JSON.stringify(data)}`, 'DefaultDataService.update');

    try {
      // 验证字段
      for (const key in data) {
        const fieldExists = metadata.fields.some((field) => field.name === key);
        if (!fieldExists) {
          this.logger.warn(
            `Field ${key} does not exist in table ${tableName}`,
            'DefaultDataService.update',
          );
        }
      }

      // 使用 QueryBuilder 执行更新操作
      const queryBuilder = this.dataSource
        .createQueryBuilder()
        .update(tableName, tableName)  // 使用表名作为别名
        .set(data)
        .where(`${tableName}.id = :id`, { id });
      
      this.logger.log(`Executing query: ${queryBuilder.getQuery()} with params: ${JSON.stringify(queryBuilder.getParameters())}`, 'DefaultDataService.update');
      const result = await queryBuilder.execute();
      
      if (result.affected && result.affected > 0) {
        // 再次查询更新后的数据
        const selectQueryBuilder = this.dataSource
          .createQueryBuilder()
          .select()
          .from(tableName, tableName)  // 使用表名作为别名
          .where(`${tableName}.id = :id`, { id });
          
        const updatedEntity = await selectQueryBuilder.getRawOne();
        
        this.logger.log(
          `Updated record ID ${id} in table: ${tableName}`,
          'DefaultDataService.update',
        );
        return updatedEntity;
      } else {
        this.logger.warn(
          `Record ID ${id} not found in table: ${tableName} for update`,
          'DefaultDataService.update',
        );
        return null;
      }
    } catch (error: any) {
      this.logger.error(
        `Error updating record ID ${id} in table: ${tableName}`,
        error.stack,
        'DefaultDataService.update',
      );

      throw error;
    }
  }

  /**
   * 动态删除数据
   * @param tableName 表名
   * @param id 记录ID
   */
  async delete(tableName: string, id: number) {
    try {
      this.logger.log(`Starting delete operation for table: ${tableName}, id: ${id}`, 'DefaultDataService.delete');
      
      // 检查表是否存在
      const metadata = await this.metadataService.getTableMetadata(tableName);
      this.logger.log(`Metadata check result for ${tableName}: ${metadata ? 'found' : 'not found'}`, 'DefaultDataService.delete');
      
      if (!metadata) {
        const errorMsg = `Table ${tableName} not found`;
        this.logger.error(errorMsg);
        throw new Error(errorMsg);
      }

      this.logger.log(
        `Deleting record ID ${id} from table: ${tableName}`,
        'DefaultDataService.delete',
      );

      // 使用 QueryBuilder 执行删除操作
      const queryBuilder = this.dataSource
        .createQueryBuilder()
        .delete()
        .from(tableName, tableName)  // 使用表名作为别名
        .where(`${tableName}.id = :id`, { id });
      
      this.logger.log(`Executing query: ${queryBuilder.getQuery()} with params: ${JSON.stringify(queryBuilder.getParameters())}`, 'DefaultDataService.delete');
      const result = await queryBuilder.execute();

      if (result.affected && result.affected > 0) {
        this.logger.log(
          `Deleted record ID ${id} from table: ${tableName}`,
          'DefaultDataService.delete',
        );
        return true;
      } else {
        this.logger.warn(
          `Record ID ${id} not found in table: ${tableName} for deletion`,
          'DefaultDataService.delete',
        );
        return false;
      }
    } catch (error: any) {
      this.logger.error(
        `Error deleting record ID ${id} from table: ${tableName}`,
        error.stack,
        'DefaultDataService.delete',
      );
      throw error;
    }
  }
}