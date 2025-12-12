import { Injectable, BadRequestException } from '@nestjs/common';
import { DefaultService } from '../default/default.service';

@Injectable()
export class PluginService {
  constructor(private readonly defaultService: DefaultService) {}

  /**
   * 创建插件
   * @param pluginData 插件数据
   * @returns 创建的插件
   */
  async createPlugin(pluginData: {
    name: string;
    code: string;
    description?: string;
    version?: string;
  }) {
    // 检查插件编码是否已存在
    const existingPlugins = await this.defaultService.findAll('sys_plugins', {
      where: { code: pluginData.code },
    });

    if (existingPlugins.data.length > 0) {
      throw new BadRequestException(`插件编码 "${pluginData.code}" 已存在`);
    }

    // 创建插件
    const plugin = await this.defaultService.create('sys_plugins', {
      name: pluginData.name,
      code: pluginData.code,
      description: pluginData.description,
      version: pluginData.version || '1.0.0',
      status: 'active',
    });

    return plugin;
  }

  /**
   * 获取所有插件
   * @returns 插件列表
   */
  async getAllPlugins() {
    const result = await this.defaultService.findAll('sys_plugins');
    return result.data;
  }

  /**
   * 获取插件详情
   * @param id 插件ID
   * @returns 插件信息
   */
  async getPluginById(id: number) {
    return await this.defaultService.findOneById('sys_plugins', id);
  }

  /**
   * 更新插件
   * @param id 插件ID
   * @param pluginData 插件数据
   * @returns 更新后的插件
   */
  async updatePlugin(id: number, pluginData: Partial<{
    name: string;
    code: string;
    description?: string;
    version?: string;
    status?: string;
  }>) {
    // 检查插件编码是否已存在（排除自身）
    if (pluginData.code) {
      const existingPlugins = await this.defaultService.findAll('sys_plugins', {
        where: { code: pluginData.code },
      });

      const pluginExists = existingPlugins.data.find(plugin => plugin.id !== id);
      if (pluginExists) {
        throw new BadRequestException(`插件编码 "${pluginData.code}" 已存在`);
      }
    }

    const plugin = await this.defaultService.update('sys_plugins', id, pluginData);
    if (!plugin) {
      throw new BadRequestException(`ID为${id}的插件不存在`);
    }

    return plugin;
  }

  /**
   * 删除插件
   * @param id 插件ID
   */
  async deletePlugin(id: number) {
    const result = await this.defaultService.delete('sys_plugins', id);
    if (!result) {
      throw new BadRequestException(`ID为${id}的插件不存在`);
    }
  }

  /**
   * 为公司启用插件
   * @param companyId 公司ID
   * @param pluginId 插件ID
   * @param config 插件配置
   * @returns 启用结果
   */
  async enablePluginForCompany(companyId: number, pluginId: number, config?: any) {
    // 检查插件是否存在
    const plugin = await this.defaultService.findOneById('sys_plugins', pluginId);
    if (!plugin) {
      throw new BadRequestException(`ID为${pluginId}的插件不存在`);
    }

    // 检查公司是否存在
    const company = await this.defaultService.findOneById('sys_companies', companyId);
    if (!company) {
      throw new BadRequestException(`ID为${companyId}的公司不存在`);
    }

    // 创建或更新公司插件关联
    const existingRelations = await this.defaultService.findAll('sys_company_plugins', {
      where: { company_id: companyId, plugin_id: pluginId },
    });

    let relation;
    if (existingRelations.data.length > 0) {
      // 更新现有关系
      relation = await this.defaultService.update('sys_company_plugins', existingRelations.data[0].id, {
        enabled: true,
        config: config || existingRelations.data[0].config,
      });
    } else {
      // 创建新关系
      relation = await this.defaultService.create('sys_company_plugins', {
        company_id: companyId,
        plugin_id: pluginId,
        enabled: true,
        config: config || {},
      });
    }

    return relation;
  }

  /**
   * 为公司禁用插件
   * @param companyId 公司ID
   * @param pluginId 插件ID
   * @returns 禁用结果
   */
  async disablePluginForCompany(companyId: number, pluginId: number) {
    // 检查插件是否存在
    const plugin = await this.defaultService.findOneById('sys_plugins', pluginId);
    if (!plugin) {
      throw new BadRequestException(`ID为${pluginId}的插件不存在`);
    }

    // 检查公司是否存在
    const company = await this.defaultService.findOneById('sys_companies', companyId);
    if (!company) {
      throw new BadRequestException(`ID为${companyId}的公司不存在`);
    }

    // 查找并更新公司插件关联
    const existingRelations = await this.defaultService.findAll('sys_company_plugins', {
      where: { company_id: companyId, plugin_id: pluginId },
    });

    if (existingRelations.data.length === 0) {
      throw new BadRequestException(`公司${companyId}未关联插件${pluginId}`);
    }

    const relation = await this.defaultService.update('sys_company_plugins', existingRelations.data[0].id, {
      enabled: false,
    });

    return relation;
  }

  /**
   * 获取公司启用的插件列表
   * @param companyId 公司ID
   * @returns 插件列表
   */
  async getPluginsForCompany(companyId: number) {
    // 检查公司是否存在
    const company = await this.defaultService.findOneById('sys_companies', companyId);
    if (!company) {
      throw new BadRequestException(`ID为${companyId}的公司不存在`);
    }

    // 获取公司启用的插件
    const result = await this.defaultService.findAll('sys_company_plugins', {
      where: { company_id: companyId, enabled: true },
    });

    // 获取插件详细信息
    const plugins: any[] = [];
    for (const relation of result.data) {
      const plugin = await this.defaultService.findOneById('sys_plugins', relation.plugin_id);
      if (plugin) {
        plugins.push({
          ...plugin,
          config: relation.config,
        });
      }
    }

    return plugins;
  }

  /**
   * 检查公司是否启用了指定插件
   * @param companyId 公司ID
   * @param pluginCode 插件编码
   * @returns 是否启用
   */
  async isPluginEnabledForCompany(companyId: number, pluginCode: string): Promise<boolean> {
    // 获取插件信息
    const plugins = await this.defaultService.findAll('sys_plugins', {
      where: { code: pluginCode },
    });

    if (plugins.data.length === 0) {
      return false;
    }

    const pluginId = plugins.data[0].id;

    // 检查公司是否启用了该插件
    const relations = await this.defaultService.findAll('sys_company_plugins', {
      where: { company_id: companyId, plugin_id: pluginId, enabled: true },
    });

    return relations.data.length > 0;
  }
}