import { Injectable } from '@nestjs/common';
import { DefaultService } from '../default/default.service';
import { Menu } from './menus.interface';

@Injectable()
export class MenusService {
  private readonly MENU_TABLE = 'sys_menus';

  constructor(private defaultService: DefaultService) {}

  async findAllMenus(): Promise<Menu[]> {
    const result = await this.defaultService.findAll(this.MENU_TABLE);
    return result.data;
  }

  async findOneMenu(id: number): Promise<Menu | undefined> {
    try {
      const menu = await this.defaultService.findOneById(this.MENU_TABLE, id);
      return menu || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async findMenusByCompany(companyId: number): Promise<Menu[]> {
    const result = await this.defaultService.findAll(this.MENU_TABLE, {
      where: { company_id: companyId },
    });
    return result.data;
  }

  async createMenu(menuData: Partial<Menu>): Promise<Menu> {
    return await this.defaultService.create(this.MENU_TABLE, menuData);
  }

  async updateMenu(
    id: number,
    menuData: Partial<Menu>,
  ): Promise<Menu | undefined> {
    try {
      const updatedMenu = await this.defaultService.update(
        this.MENU_TABLE,
        id,
        menuData,
      );
      return updatedMenu || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async removeMenu(id: number): Promise<void> {
    await this.defaultService.delete(this.MENU_TABLE, id);
  }
}