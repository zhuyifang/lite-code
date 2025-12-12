import apiClient from './axios';
import type { Menu } from '../types/menu';

/**
 * 菜单相关API接口
 */
export class MenuApi {
  /**
   * 获取所有菜单
   */
  static async getAllMenus(): Promise<Menu[]> {
    try {
      const response = await apiClient.get('/menus');
      return response.data;
    } catch (error) {
      console.error('获取菜单列表失败:', error);
      throw error;
    }
  }

  /**
   * 根据公司ID获取菜单
   * @param companyId 公司ID
   */
  static async getMenusByCompany(companyId: number): Promise<Menu[]> {
    try {
      const response = await apiClient.get(`/menus/company/${companyId}`);
      return response.data;
    } catch (error) {
      console.error('根据公司ID获取菜单失败:', error);
      throw error;
    }
  }

  /**
   * 创建菜单
   * @param menuData 菜单数据
   */
  static async createMenu(menuData: Partial<Menu>): Promise<Menu> {
    try {
      const response = await apiClient.post('/menus', menuData);
      return response.data;
    } catch (error) {
      console.error('创建菜单失败:', error);
      throw error;
    }
  }

  /**
   * 更新菜单
   * @param id 菜单ID
   * @param menuData 菜单数据
   */
  static async updateMenu(id: number, menuData: Partial<Menu>): Promise<Menu> {
    try {
      const response = await apiClient.patch(`/menus/${id}`, menuData);
      return response.data;
    } catch (error) {
      console.error('更新菜单失败:', error);
      throw error;
    }
  }

  /**
   * 删除菜单
   * @param id 菜单ID
   */
  static async deleteMenu(id: number): Promise<void> {
    try {
      await apiClient.delete(`/menus/${id}`);
    } catch (error) {
      console.error('删除菜单失败:', error);
      throw error;
    }
  }
}