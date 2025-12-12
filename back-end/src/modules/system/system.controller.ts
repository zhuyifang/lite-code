import { Controller, Post, Body, HttpCode, HttpStatus, Logger, Get, Param } from '@nestjs/common';
import { SystemService } from './system.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam } from '@nestjs/swagger';

@ApiTags('system')
@Controller('system')
export class SystemController {
  private readonly logger = new Logger(SystemController.name);

  constructor(private readonly systemService: SystemService) {}

  @ApiOperation({ summary: '清空数据库' })
  @ApiResponse({ status: 200, description: '数据库清空成功' })
  @Post('reset')
  @HttpCode(HttpStatus.OK)
  async resetDatabase() {
    this.logger.log('收到清空数据库请求');
    return await this.systemService.resetDatabase();
  }

  @ApiOperation({ summary: '执行SQL语句或文件' })
  @ApiResponse({ status: 200, description: 'SQL执行成功' })
  @ApiBody({ 
    schema: {
      type: 'object',
      properties: {
        sql: { type: 'string', description: 'SQL语句' },
        filePath: { type: 'string', description: 'SQL文件路径' }
      }
    }
  })
  @Post('execute-sql')
  @HttpCode(HttpStatus.OK)
  async executeSqlFile(@Body() body: { sql?: string; filePath?: string }) {
    this.logger.log(`收到执行SQL请求: ${body.sql || body.filePath}`);
    if (body.sql) {
      return await this.systemService.executeSql(body.sql);
    } else if (body.filePath) {
      return await this.systemService.executeSqlFile(body.filePath);
    } else {
      return { success: false, message: '必须提供sql或filePath参数' };
    }
  }

  @ApiOperation({ summary: '获取表的元数据信息，包括关联表' })
  @ApiResponse({ status: 200, description: '成功获取表元数据' })
  @ApiResponse({ status: 404, description: '未找到指定表' })
  @ApiParam({ name: 'tableName', description: '表名称' })
  @Get('metadata/:tableName')
  async getTableMetadata(@Param('tableName') tableName: string) {
    this.logger.log(`收到获取表${tableName}元数据请求`);
    
    // 从defaultService获取metadataService
    const metadataService = this.systemService['defaultService']['metadataService'];
    
    // 获取主表元数据
    const tableMetadata = await metadataService.getTableMetadata(tableName);
    
    if (!tableMetadata) {
      return { success: false, message: `未找到表 ${tableName} 的元数据` };
    }
    
    // 获取关联表元数据
    const relatedTablesMetadata = {};
    
    for (const fk of tableMetadata.foreignKeys) {
      const relatedTableName = fk.foreign_table_name;
      if (relatedTableName && !relatedTablesMetadata[relatedTableName]) {
        const relatedMetadata = await metadataService.getTableMetadata(relatedTableName);
        if (relatedMetadata) {
          relatedTablesMetadata[relatedTableName] = relatedMetadata;
        }
      }
    }
    
    return {
      success: true,
      data: {
        table: tableMetadata,
        relatedTables: relatedTablesMetadata
      }
    };
  }
}