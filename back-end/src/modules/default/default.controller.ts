import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  Res,
  Logger,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DefaultService } from './default.service';
import { Resource, Action, DataScope } from '../../common/decorators';

@Controller('items')
@Resource('items')
export class DefaultController {
  private readonly logger = new Logger(DefaultController.name);

  constructor(
    private readonly defaultService: DefaultService,
  ) {}

  // 新增接口：刷新元数据缓存（放在前面确保路由优先匹配）
  @Post('refresh-metadata')
  @Action('manage')
  async refreshMetadata(@Res() res: Response) {
    try {
      this.logger.log('Manual metadata refresh requested', 'DefaultController.refreshMetadata');
      await this.defaultService.refreshMetadata();
      this.logger.log('Metadata refreshed successfully', 'DefaultController.refreshMetadata');
      
      res.json({
        message: '元数据刷新成功',
      });
    } catch (error: any) {
      this.logger.error(
        'Error refreshing metadata', 
        error.stack,
        'DefaultController.refreshMetadata'
      );
      
      res.status(500).json({
        error: 'Internal server error',
        message: error.message
      });
    }
  }

  @Get(':table')
  @Action('read')
  @DataScope({ companyScoped: true, departmentScoped: false })
  async findAll(
    @Param('table') table: string,
    @Query() query: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      this.logger.log(`Received request to find all records from table: ${table}`, 'DefaultController.findAll');
      this.logger.log(`Original query for table ${table}: ${JSON.stringify(query)}`, 'DefaultController.findAll');
      
      // 使用作用域过滤的查询参数（如果有的话）
      const effectiveQuery = (req as any).scopedQuery || query;
      this.logger.log(`Effective query for table ${table}: ${JSON.stringify(effectiveQuery)}`, 'DefaultController.findAll');
      
      this.logger.log(`Calling defaultService.findAll for table: ${table}`, 'DefaultController.findAll');
      const result = await this.defaultService.findAll(table, effectiveQuery);
      this.logger.log(`Successfully found ${result.total} records from table: ${table}`, 'DefaultController.findAll');
      
      res.json(result);
    } catch (error) {
      this.logger.error(`Error finding records from table ${table}`, error.stack, 'DefaultController.findAll');
      res.status(500).json({ 
        message: 'Internal Server Error',
        error: error.message 
      });
    }
  }

  @Get(':table/:id')
  @Action('read')
  @DataScope({ companyScoped: true, departmentScoped: false })
  async findOne(
    @Param('table') table: string,
    @Param('id') id: string,
    @Query() query: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      this.logger.log(`Received request to find record by ID ${id} from table: ${table}`, 'DefaultController.findOne');
      this.logger.log(`Original query for table ${table}: ${JSON.stringify(query)}`, 'DefaultController.findOne');
      
      // 使用作用域过滤的查询参数（如果有的话）
      const effectiveQuery = (req as any).scopedQuery || query;
      this.logger.log(`Effective query for table ${table}: ${JSON.stringify(effectiveQuery)}`, 'DefaultController.findOne');
      
      this.logger.log(`Calling defaultService.findOneById for table: ${table}, id: ${id}`, 'DefaultController.findOne');
      const data = await this.defaultService.findOneById(table, parseInt(id, 10), effectiveQuery);
      
      if (!data) {
        res.status(404).json({ message: 'Record not found' });
        return;
      }
      
      res.json({ data });
    } catch (error) {
      this.logger.error(`Error finding record by ID ${id} from table ${table}`, error.stack, 'DefaultController.findOne');
      res.status(500).json({ 
        message: 'Internal Server Error',
        error: error.message 
      });
    }
  }

  @Post(':table')
  @Action('create')
  @DataScope({ companyScoped: true, departmentScoped: false })
  async create(
    @Param('table') table: string,
    @Body() body: any,
    @Req() req: Request,
    @Res() res: Response
  ) {
    try {
      this.logger.log(`Received request to create record in table: ${table}`, 'DefaultController.create');
      this.logger.log(`Request body for table ${table}: ${JSON.stringify(body)}`, 'DefaultController.create');
      
      // 使用作用域过滤的查询参数（如果有的话）
      const effectiveBody = { ...body };
      
      // 如果请求中有公司ID过滤，确保创建的数据属于正确的公司
      if ((req as any).scopedQuery?.where?.company_id && !effectiveBody.company_id) {
        effectiveBody.company_id = (req as any).scopedQuery.where.company_id;
      }
      
      // 如果请求中有部门ID过滤，确保创建的数据属于正确的部门
      if ((req as any).scopedQuery?.where?.department_id && !effectiveBody.department_id) {
        effectiveBody.department_id = (req as any).scopedQuery.where.department_id;
      }
      
      this.logger.log(`Calling defaultService.create for table: ${table}`, 'DefaultController.create');
      const data = await this.defaultService.create(table, effectiveBody);
      
      res.status(201).json({ data });
    } catch (error) {
      this.logger.error(`Error creating record in table ${table}`, error.stack, 'DefaultController.create');
      res.status(500).json({ 
        message: 'Internal Server Error',
        error: error.message 
      });
    }
  }

  @Patch(':table/:id')
  @Action('update')
  @DataScope({ companyScoped: true, departmentScoped: false })
  async update(
    @Param('table') table: string,
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      this.logger.log(`Received request to update record by ID ${id} in table: ${table}`, 'DefaultController.update');
      this.logger.log(`Request body for table ${table}: ${JSON.stringify(body)}`, 'DefaultController.update');
      
      this.logger.log(`Calling defaultService.update for table: ${table}`, 'DefaultController.update');
      const data = await this.defaultService.update(table, parseInt(id, 10), body);
      
      if (!data) {
        res.status(404).json({ message: 'Record not found' });
        return;
      }
      
      res.json({ data });
    } catch (error) {
      this.logger.error(`Error updating record by ID ${id} in table ${table}`, error.stack, 'DefaultController.update');
      res.status(500).json({ 
        message: 'Internal Server Error',
        error: error.message 
      });
    }
  }

  @Delete(':table/:id')
  @Action('delete')
  @DataScope({ companyScoped: true, departmentScoped: false })
  async delete(
    @Param('table') table: string,
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      this.logger.log(`Received request to delete record by ID ${id} from table: ${table}`, 'DefaultController.delete');
      
      this.logger.log(`Calling defaultService.delete for table: ${table}`, 'DefaultController.delete');
      await this.defaultService.delete(table, parseInt(id, 10));
      
      res.status(204).send();
    } catch (error) {
      this.logger.error(`Error deleting record by ID ${id} from table ${table}`, error.stack, 'DefaultController.delete');
      res.status(500).json({ 
        message: 'Internal Server Error',
        error: error.message 
      });
    }
  }
}