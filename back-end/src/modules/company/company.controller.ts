import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { CompanyService } from './company.service';

@Controller('companies')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  /**
   * 创建新公司接口
   * @param companyData 公司基本信息及管理员信息
   * @returns 创建的公司信息
   */
  @Post()
  async createCompany(
    @Body() companyData: { 
      name: string; 
      code: string; 
      description?: string;
      admin?: {
        email: string;
        password: string;
        nickname: string;
      }
    },
  ) {
    if (!companyData.name || !companyData.code) {
      throw new BadRequestException('公司名称和编码是必需的');
    }

    const company = await this.companyService.createCompany(companyData);
    
    return {
      data: company,
      message: '公司创建成功',
    };
  }

  /**
   * 获取公司详情
   * @param id 公司ID
   * @returns 公司信息
   */
  @Get(':id')
  async getCompanyById(@Param('id', ParseIntPipe) id: number) {
    const company = await this.companyService.getCompanyById(id);
    
    if (!company) {
      throw new BadRequestException(`ID为${id}的公司不存在`);
    }
    
    return {
      data: company,
      message: '获取公司信息成功',
    };
  }

  /**
   * 获取所有公司列表
   * @returns 公司列表
   */
  @Get()
  async getAllCompanies() {
    const companies = await this.companyService.getAllCompanies();
    
    return {
      data: companies,
      message: '获取公司列表成功',
    };
  }
}