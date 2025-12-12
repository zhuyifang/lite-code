import { Injectable, Logger } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';
import { DefaultService } from '../default/default.service';
import { readFileSync } from 'fs';
import { join } from 'path';
import { MetadataService } from '../../common/services/metadata.service';

const execPromise = promisify(exec);

@Injectable()
export class SystemService {
  private readonly logger = new Logger(SystemService.name);

  constructor(
    private readonly defaultService: DefaultService,
    private readonly metadataService: MetadataService
  ) {
  }

  /**
   * 清空数据库
   * 注意：这是一个危险操作，会删除所有数据
   */
  async resetDatabase(): Promise<{ success: boolean; message: string }> {
    try {
      // 动态获取所有表名
      const tables = await this.getAllTableNames();
      
      // 按照依赖关系排序表名，确保外键依赖的表先被清空
      const sortedTables = this.sortTablesByDependency(tables);
      
      // 删除所有数据但保留表结构
      for (const table of sortedTables) {
        try {
          // 获取表中所有记录的ID
          const result = await this.defaultService.findAll(table, { fields: ['id'] });
          
          // 删除每条记录
          for (const record of result.data) {
            await this.defaultService.delete(table, record.id);
          }
          
          this.logger.log(`已清空表: ${table}`);
        } catch (error) {
          this.logger.warn(`清空表 ${table} 时出错: ${error.message}`);
          // 继续处理下一个表
        }
      }

      return { success: true, message: '数据库已经重置' };
    } catch (error) {
      this.logger.error('清空数据库失败', error);
      return { success: false, message: `清空数据库失败: ${error.message}` };
    }
  }

  /**
   * 获取所有用户定义的表名
   */
  private async getAllTableNames(): Promise<string[]> {
    try {
      // 获取所有元数据表名
      const metadata = this.metadataService.getAllMetadata();
      return Array.from(metadata.keys());
    } catch (error) {
      this.logger.error('获取表名列表失败', error);
      throw error;
    }
  }

  /**
   * 根据表依赖关系排序表名
   * @param tables 表名列表
   */
  private sortTablesByDependency(tables: string[]): string[] {
    // 定义一些关键表的优先级，确保被外键引用的表最后清空
    const priorityMap: { [key: string]: number } = {
      'sys_companies': 100,
      'sys_roles': 90,
      'sys_departments': 80,
      'sys_users': 70,
      'sys_plugins': 60,
      // 其他表使用默认优先级
    };
    
    return [...tables].sort((a, b) => {
      const priorityA = priorityMap[a] || 0;
      const priorityB = priorityMap[b] || 0;
      return priorityB - priorityA;
    });
  }

  /**
   * 执行SQL语句
   * @param sql SQL语句
   */
  async executeSql(sql: string): Promise<{ success: boolean; message: string }> {
    try {
      // 使用TypeORM的DataSource直接执行原始SQL
      await this.defaultService['defaultDataService']['dataSource'].query(sql);
      
      this.logger.log(`SQL语句执行成功`);
      return { success: true, message: 'SQL语句执行成功' };
    } catch (error) {
      this.logger.error('执行SQL语句失败', error);
      return { success: false, message: `执行SQL语句失败: ${error.message}` };
    }
  }

  /**
   * 执行SQL文件
   * @param sqlFilePath SQL文件路径
   */
  async executeSqlFile(sqlFilePath: string): Promise<{ success: boolean; message: string }> {
    try {
      // 读取SQL文件内容
      const sql = readFileSync(sqlFilePath, 'utf8');
      
      // 分割成单独的语句并逐个执行
      const statements = this.parseSqlStatements(sql);

      let executedCount = 0;
      for (const statement of statements) {
        if (statement.trim().length === 0) {
          // 跳过空语句
          continue;
        }
        
        try {
          // 使用TypeORM的DataSource直接执行原始SQL
          await this.defaultService['defaultDataService']['dataSource'].query(statement);
          this.logger.log(`执行SQL语句: ${statement.substring(0, 50)}...`);
          executedCount++;
        } catch (stmtError) {
          this.logger.warn(`执行SQL语句失败: ${statement.substring(0, 50)}...`, stmtError);
          // 继续执行其他语句
        }
      }

      this.logger.log(`SQL文件执行完成，共执行 ${executedCount} 条语句`);
      return { success: true, message: `SQL文件执行成功，共执行 ${executedCount} 条语句` };
    } catch (error) {
      this.logger.error('执行SQL文件失败', error);
      return { success: false, message: `执行SQL文件失败: ${error.message}` };
    }
  }

  /**
   * 解析SQL语句
   * @param sql SQL文本
   */
  private parseSqlStatements(sql: string): string[] {
    // 按分号分割SQL语句
    const rawStatements = sql.split(';');
    const statements: string[] = [];
    
    for (let i = 0; i < rawStatements.length; i++) {
      let statement = rawStatements[i];
      
      // 移除语句前后的空白字符
      statement = statement.trim();
      
      // 如果语句为空则跳过
      if (statement.length === 0) {
        continue;
      }
      
      // 如果语句以注释开头，也需要保留（因为注释可能和SQL在同一行）
      if (statement.startsWith('--') || statement.startsWith('/*')) {
        // 对于以注释开头的行，我们需要检查是否还有实际的SQL代码
        const lines = statement.split('\n');
        let actualSql = '';
        for (const line of lines) {
          if (!line.trim().startsWith('--') && !line.trim().startsWith('/*') && line.trim().length > 0) {
            actualSql += line + '\n';
          }
        }
        if (actualSql.trim().length > 0) {
          statements.push(actualSql.trim());
        }
      } else {
        // 普通SQL语句
        statements.push(statement);
      }
    }
    
    return statements;
  }
}