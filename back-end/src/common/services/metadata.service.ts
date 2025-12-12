import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { DataSource, QueryRunner } from 'typeorm';

export interface FieldInfo {
  name: string;
  type: string;
  nullable: boolean;
  defaultValue: any;
  isPrimary: boolean;
  isUnique: boolean;
}

export interface TableMetadata {
  tableName: string;
  fields: FieldInfo[];
  primaryKey: string[];
  foreignKeys: any[];
  indexes: any[];
}

@Injectable()
export class MetadataService implements OnModuleInit {
  private metadataCache: Map<string, TableMetadata> = new Map();
  private initialized = false;
  private readonly logger = new Logger(MetadataService.name);

  constructor(
    private dataSource: DataSource,
  ) {}

  async onModuleInit() {
    // 应用启动时加载元数据到缓存
    await this.loadMetadata();
    this.initialized = true;
  }

  /**
   * 加载所有表的元数据到缓存
   */
  async loadMetadata() {
    // 清空现有缓存
    this.metadataCache.clear();

    try {
      // 获取所有表名
      const queryRunner: QueryRunner = this.dataSource.createQueryRunner();
      const tablesResult = await queryRunner.query(
        "SELECT tablename FROM pg_tables WHERE schemaname = 'public'"
      );
      await queryRunner.release();
      
      this.logger.log(`Found ${tablesResult.length} tables in database: ${JSON.stringify(tablesResult)}`);
      
      // 为每个表加载元数据
      for (const table of tablesResult) {
        const tableName = table.tablename;
        const metadata = await this.loadTableMetadata(tableName);
        this.metadataCache.set(tableName, metadata);
      }

      this.logger.log(`Loaded metadata for ${this.metadataCache.size} tables`);
    } catch (error: any) {
      this.logger.error('Failed to load metadata', error.stack);
      throw error;
    }
  }

  /**
   * 加载单个表的元数据
   * @param tableName 表名
   */
  private async loadTableMetadata(tableName: string): Promise<TableMetadata> {
    const queryRunner: QueryRunner = this.dataSource.createQueryRunner();
    
    try {
      // 获取字段信息
      const columnsResult = await queryRunner.query(
        `
        SELECT 
          column_name as name,
          data_type as type,
          is_nullable = 'YES' as nullable,
          column_default as default_value,
          CASE WHEN column_name IN (
            SELECT a.attname
            FROM pg_index i
            JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
            WHERE i.indrelid = (SELECT oid FROM pg_class WHERE relname = $1) AND i.indisprimary
          ) THEN true ELSE false END as is_primary,
          FALSE as is_unique  -- 简化处理，实际应该检查约束
        FROM information_schema.columns 
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position
        `,
        [tableName]
      );

      // 获取主键信息
      const primaryKeyResult = await queryRunner.query(
        `
        SELECT a.attname as column_name
        FROM pg_index i
        JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
        WHERE i.indrelid = (SELECT oid FROM pg_class WHERE relname = $1) AND i.indisprimary
        `,
        [tableName]
      );
      
      const primaryKey = primaryKeyResult.map((row: any) => row.column_name);

      // 获取外键信息
      const foreignKeysResult = await queryRunner.query(
        `
        SELECT
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM 
          information_schema.table_constraints AS tc 
          JOIN information_schema.key_column_usage AS kcu
            ON tc.constraint_name = kcu.constraint_name
            AND tc.table_schema = kcu.table_schema
          JOIN information_schema.constraint_column_usage AS ccu
            ON ccu.constraint_name = tc.constraint_name
            AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = $1
        `,
        [tableName]
      );

      // 如果没有找到外键约束，使用空数组
      // 注意：我们不使用 sys_relations 表，所有关系都应该通过数据库层面的外键约束来获取
      let enhancedForeignKeys = foreignKeysResult;

      // 如果还是没有找到关系，尝试通过字段名推断（xxx_id格式的字段）
      if (enhancedForeignKeys.length === 0) {
        try {
          // 查找符合 xxx_id 命名规范的字段，并尝试推断它们可能关联的表
          const inferredForeignKeys = columnsResult
            .filter((column: any) => column.name.endsWith('_id') && column.name !== 'id')
            .map((column: any) => {
              // 从字段名推测表名 (去掉 _id 后缀，并加上 sys_ 前缀)
              const inferredTableName = `sys_${column.name.substring(0, column.name.length - 3)}`;
              // 处理复数形式
              const inferredTableNamePlural = `${inferredTableName}s`;
              
              return {
                column_name: column.name,
                foreign_table_name: inferredTableName,
                foreign_column_name: 'id',
                inferred: true  // 标记这是推断的关系
              };
            });
          
          if (inferredForeignKeys.length > 0) {
            enhancedForeignKeys = inferredForeignKeys;
          }
        } catch (inferError) {
          this.logger.warn(`Could not infer foreign keys for ${tableName}: ${inferError.message}`, 'MetadataService.loadTableMetadata');
        }
      }

      // 简化的索引信息（实际项目中可能需要更详细的信息）
      const indexes: any[] = [];
      
      await queryRunner.release();

      return {
        tableName,
        fields: columnsResult,
        primaryKey,
        foreignKeys: enhancedForeignKeys,
        indexes
      };
    } catch (error) {
      await queryRunner.release();
      throw error;
    }
  }

  /**
   * 获取指定表的元数据
   * @param tableName 表名
   */
  async getTableMetadata(tableName: string): Promise<TableMetadata | undefined> {
    this.logger.log(`Checking metadata cache for table: ${tableName}`, 'MetadataService.getTableMetadata');
    this.logger.log(`Current cache keys: ${Array.from(this.metadataCache.keys()).join(', ')}`, 'MetadataService.getTableMetadata');
    
    // 如果缓存中没有该表的元数据，则懒加载
    if (!this.metadataCache.has(tableName)) {
      this.logger.log(`Table ${tableName} not found in cache, attempting to load metadata`, 'MetadataService.getTableMetadata');
      try {
        // 懒加载特定表的元数据并等待结果
        const metadata = await this.loadTableMetadata(tableName);
        this.logger.log(`Successfully loaded metadata for table: ${tableName}`, 'MetadataService.getTableMetadata');
        this.metadataCache.set(tableName, metadata);
        this.logger.log(`Cached metadata for table: ${tableName}`, 'MetadataService.getTableMetadata');
        return metadata;
      } catch (error: any) {
        this.logger.error(`Failed to load metadata for table ${tableName}`, error.stack, 'MetadataService.getTableMetadata');
        return undefined;
      }
    }
    
    this.logger.log(`Found metadata for table ${tableName} in cache`, 'MetadataService.getTableMetadata');
    return this.metadataCache.get(tableName);
  }

  /**
   * 获取所有表的元数据
   */
  getAllMetadata(): Map<string, TableMetadata> {
    return this.metadataCache;
  }

  /**
   * 刷新元数据缓存
   */
  async refreshMetadata(): Promise<void> {
    await this.loadMetadata();
  }

  /**
   * 检查服务是否已初始化
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}