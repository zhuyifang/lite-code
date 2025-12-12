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
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Controller('items')
export class DefaultController {
  @Get(':table')
  async findAll(
    @Param('table') table: string,
    @Query() query: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // TODO: 实现通用查询逻辑
    res.json({
      table,
      query,
      message: `获取 ${table} 表数据列表`,
    });
  }

  @Get(':table/:id')
  async findOne(
    @Param('table') table: string,
    @Param('id') id: string,
    @Query() query: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // TODO: 实现单条记录查询逻辑
    res.json({
      table,
      id,
      query,
      message: `获取 ${table} 表中 ID 为 ${id} 的记录`,
    });
  }

  @Post(':table')
  async create(
    @Param('table') table: string,
    @Body() body: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // TODO: 实现创建记录逻辑
    res.status(201).json({
      table,
      data: body,
      message: `在 ${table} 表中创建新记录`,
    });
  }

  @Patch(':table/:id')
  async update(
    @Param('table') table: string,
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // TODO: 实现更新记录逻辑
    res.json({
      table,
      id,
      data: body,
      message: `更新 ${table} 表中 ID 为 ${id} 的记录`,
    });
  }

  @Delete(':table/:id')
  async delete(
    @Param('table') table: string,
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // TODO: 实现删除记录逻辑
    res.json({
      table,
      id,
      message: `删除 ${table} 表中 ID 为 ${id} 的记录`,
    });
  }
}
