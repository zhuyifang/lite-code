import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  Query,
  ParseIntPipe,
  NotFoundException,
  BadRequestException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileService } from './file.service';
import { appConfig } from '../../config/app.config';

@Controller('files')
export class FileController {
  constructor(private readonly fileService: FileService) {}

  // 文件相关接口
  @Get()
  async getFiles(): Promise<any[]> {
    return await this.fileService.findAllFiles();
  }

  @Get(':id')
  async getFileById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<any> {
    const file = await this.fileService.findOneFile(id);
    if (!file) {
      throw new NotFoundException(`文件ID ${id} 不存在`);
    }
    return file;
  }

  @Get('folder/:folderId')
  async getFilesByFolder(
    @Param('folderId', ParseIntPipe) folderId: number,
  ): Promise<any[]> {
    return await this.fileService.findFilesByFolder(folderId);
  }

  @Post()
  async createFile(@Body() fileData: Partial<any>): Promise<any> {
    return await this.fileService.createFile(fileData);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('folderId') folderId?: number
  ): Promise<any> {
    if (!file) {
      throw new BadRequestException('文件是必需的');
    }

    // 验证文件类型
    if (!this.isValidFileType(file.mimetype, file.originalname)) {
      throw new BadRequestException('不支持的文件类型。仅支持图片、音视频、压缩包以及apk和ipa文件');
    }

    // 保存上传的文件
    const savedFile = await this.fileService.saveUploadedFile(
      file.originalname,
      file.buffer,
      folderId
    );

    return {
      data: savedFile,
      message: '文件上传成功',
    };
  }

  @Post(':id')
  async updateFile(
    @Param('id', ParseIntPipe) id: number,
    @Body() fileData: Partial<any>,
  ): Promise<any> {
    const file = await this.fileService.updateFile(id, fileData);
    if (!file) {
      throw new NotFoundException(`文件ID ${id} 不存在`);
    }
    return file;
  }

  @Delete(':id')
  async deleteFile(@Param('id', ParseIntPipe) id: number): Promise<void> {
    // 检查文件是否存在
    const file = await this.fileService.findOneFile(id);
    if (!file) {
      throw new NotFoundException(`文件ID ${id} 不存在`);
    }

    return await this.fileService.removeFile(id);
  }

  // 文件夹相关接口
  @Get('folders')
  async getFolders(): Promise<any[]> {
    return await this.fileService.findAllFolders();
  }

  @Get('folders/:id')
  async getFolderById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<any> {
    const folder = await this.fileService.findOneFolder(id);
    if (!folder) {
      throw new NotFoundException(`文件夹ID ${id} 不存在`);
    }
    return folder;
  }

  @Get('folders/subfolders/:parentFolderId')
  async getSubfolders(
    @Param('parentFolderId', ParseIntPipe) parentFolderId: number,
  ): Promise<any[]> {
    return await this.fileService.findSubfolders(parentFolderId);
  }

  @Post('folders')
  async createFolder(@Body() folderData: Partial<any>): Promise<any> {
    return await this.fileService.createFolder(folderData);
  }

  @Post('folders/:id')
  async updateFolder(
    @Param('id', ParseIntPipe) id: number,
    @Body() folderData: Partial<any>,
  ): Promise<any> {
    const folder = await this.fileService.updateFolder(id, folderData);
    if (!folder) {
      throw new NotFoundException(`文件夹ID ${id} 不存在`);
    }
    return folder;
  }

  @Delete('folders/:id')
  async deleteFolder(@Param('id', ParseIntPipe) id: number): Promise<void> {
    // 检查文件夹是否存在
    const folder = await this.fileService.findOneFolder(id);
    if (!folder) {
      throw new NotFoundException(`文件夹ID ${id} 不存在`);
    }

    return await this.fileService.removeFolder(id);
  }

  /**
   * 验证文件类型是否被支持
   * @param mimetype 文件的 MIME 类型
   * @param filename 文件名
   * @returns boolean 是否为支持的文件类型
   */
  private isValidFileType(mimetype: string, filename: string): boolean {
    // 从配置中获取支持的 MIME 类型和扩展名
    const { allowedMimeTypes, allowedExtensions } = appConfig.fileUpload;

    // 检查扩展名（针对 APK 和 IPA 文件）
    const fileExtension = filename.substring(filename.lastIndexOf('.')).toLowerCase();

    // 返回是否为支持的 MIME 类型或扩展名
    return allowedMimeTypes.includes(mimetype) || allowedExtensions.includes(fileExtension);
  }
}