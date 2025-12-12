import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  NotFoundException,
} from '@nestjs/common';
import { MenusService } from './menus.service';
import { Menu } from './menus.interface';

@Controller('menus')
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get()
  async getMenus(): Promise<Menu[]> {
    return await this.menusService.findAllMenus();
  }

  @Get(':id')
  async getMenuById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Menu> {
    const menu = await this.menusService.findOneMenu(id);
    if (!menu) {
      throw new NotFoundException(`菜单ID ${id} 不存在`);
    }
    return menu;
  }

  @Get('company/:companyId')
  async getMenusByCompany(
    @Param('companyId', ParseIntPipe) companyId: number,
  ): Promise<Menu[]> {
    return await this.menusService.findMenusByCompany(companyId);
  }

  @Post()
  async createMenu(
    @Body() menuData: Partial<Menu>,
  ): Promise<Menu> {
    return await this.menusService.createMenu(menuData);
  }

  @Patch(':id')
  async updateMenu(
    @Param('id', ParseIntPipe) id: number,
    @Body() menuData: Partial<Menu>,
  ): Promise<Menu> {
    const menu = await this.menusService.updateMenu(id, menuData);
    if (!menu) {
      throw new NotFoundException(`菜单ID ${id} 不存在`);
    }
    return menu;
  }

  @Delete(':id')
  async deleteMenu(@Param('id', ParseIntPipe) id: number): Promise<void> {
    // 检查菜单是否存在
    const menu = await this.menusService.findOneMenu(id);
    if (!menu) {
      throw new NotFoundException(`菜单ID ${id} 不存在`);
    }

    return await this.menusService.removeMenu(id);
  }
}