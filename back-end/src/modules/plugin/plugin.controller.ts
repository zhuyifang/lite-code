import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { PluginService } from './plugin.service';

@Controller('plugins')
export class PluginController {
  constructor(private readonly pluginService: PluginService) {}

  /**
   * 创建插件
   * @param pluginData 插件数据
   * @returns 创建的插件
   */
  @Post()
  async createPlugin(
    @Body() pluginData: {
      name: string;
      code: string;
      description?: string;
      version?: string;
    },
  ) {
    if (!pluginData.name || !pluginData.code) {
      throw new BadRequestException('插件名称和编码是必需的');
    }

    const plugin = await this.pluginService.createPlugin(pluginData);

    return {
      data: plugin,
      message: '插件创建成功',
    };
  }

  /**
   * 获取所有插件
   * @returns 插件列表
   */
  @Get()
  async getAllPlugins() {
    const plugins = await this.pluginService.getAllPlugins();

    return {
      data: plugins,
      message: '获取插件列表成功',
    };
  }

  /**
   * 获取插件详情
   * @param id 插件ID
   * @returns 插件信息
   */
  @Get(':id')
  async getPluginById(@Param('id', ParseIntPipe) id: number) {
    const plugin = await this.pluginService.getPluginById(id);

    if (!plugin) {
      throw new BadRequestException(`ID为${id}的插件不存在`);
    }

    return {
      data: plugin,
      message: '获取插件信息成功',
    };
  }

  /**
   * 更新插件
   * @param id 插件ID
   * @param pluginData 插件数据
   * @returns 更新后的插件
   */
  @Put(':id')
  async updatePlugin(
    @Param('id', ParseIntPipe) id: number,
    @Body() pluginData: Partial<{
      name: string;
      code: string;
      description?: string;
      version?: string;
      status?: string;
    }>,
  ) {
    const plugin = await this.pluginService.updatePlugin(id, pluginData);

    return {
      data: plugin,
      message: '插件更新成功',
    };
  }

  /**
   * 删除插件
   * @param id 插件ID
   */
  @Delete(':id')
  async deletePlugin(@Param('id', ParseIntPipe) id: number) {
    await this.pluginService.deletePlugin(id);

    return {
      message: '插件删除成功',
    };
  }

  /**
   * 为公司启用插件
   * @param companyId 公司ID
   * @param pluginId 插件ID
   * @param body 请求体，包含配置信息
   * @returns 启用结果
   */
  @Post(':pluginId/companies/:companyId/enable')
  async enablePluginForCompany(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Param('pluginId', ParseIntPipe) pluginId: number,
    @Body() body?: { config?: any },
  ) {
    const result = await this.pluginService.enablePluginForCompany(
      companyId,
      pluginId,
      body?.config,
    );

    return {
      data: result,
      message: '插件启用成功',
    };
  }

  /**
   * 为公司禁用插件
   * @param companyId 公司ID
   * @param pluginId 插件ID
   * @returns 禁用结果
   */
  @Post(':pluginId/companies/:companyId/disable')
  async disablePluginForCompany(
    @Param('companyId', ParseIntPipe) companyId: number,
    @Param('pluginId', ParseIntPipe) pluginId: number,
  ) {
    const result = await this.pluginService.disablePluginForCompany(companyId, pluginId);

    return {
      data: result,
      message: '插件禁用成功',
    };
  }

  /**
   * 获取公司启用的插件列表
   * @param companyId 公司ID
   * @returns 插件列表
   */
  @Get('companies/:companyId')
  async getPluginsForCompany(@Param('companyId', ParseIntPipe) companyId: number) {
    const plugins = await this.pluginService.getPluginsForCompany(companyId);

    return {
      data: plugins,
      message: '获取公司插件列表成功',
    };
  }
}