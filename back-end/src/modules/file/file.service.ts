import { Injectable } from '@nestjs/common';
import { DefaultService } from '../default/default.service';
import { createWriteStream, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { appConfig } from '../../config/app.config';

@Injectable()
export class FileService {
  private readonly FILE_TABLE = 'sys_files';
  private readonly FOLDER_TABLE = 'sys_folders';
  private readonly UPLOAD_DIR = join(process.cwd(), appConfig.fileUpload.uploadDir);

  constructor(private defaultService: DefaultService) {
    // 确保上传目录存在
    if (!existsSync(this.UPLOAD_DIR)) {
      mkdirSync(this.UPLOAD_DIR, { recursive: true });
    }
  }

  // 文件相关方法
  async findAllFiles(): Promise<any[]> {
    const result = await this.defaultService.findAll(this.FILE_TABLE);
    return result.data;
  }

  async findOneFile(id: number): Promise<any | undefined> {
    try {
      const file = await this.defaultService.findOneById(this.FILE_TABLE, id);
      return file || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async findFilesByFolder(folderId: number): Promise<any[]> {
    const result = await this.defaultService.findAll(this.FILE_TABLE, {
      where: { folderId },
    });
    return result.data;
  }

  async createFile(fileData: Partial<any>): Promise<any> {
    return await this.defaultService.create(this.FILE_TABLE, fileData);
  }

  async updateFile(
    id: number,
    fileData: Partial<any>,
  ): Promise<any | undefined> {
    try {
      const updatedFile = await this.defaultService.update(
        this.FILE_TABLE,
        id,
        fileData,
      );
      return updatedFile || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async removeFile(id: number): Promise<void> {
    await this.defaultService.delete(this.FILE_TABLE, id);
  }

  // 文件夹相关方法
  async findAllFolders(): Promise<any[]> {
    const result = await this.defaultService.findAll(this.FOLDER_TABLE);
    return result.data;
  }

  async findOneFolder(id: number): Promise<any | undefined> {
    try {
      const folder = await this.defaultService.findOneById(this.FOLDER_TABLE, id);
      return folder || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async findSubfolders(parentFolderId: number): Promise<any[]> {
    const result = await this.defaultService.findAll(this.FOLDER_TABLE, {
      where: { parentFolderId },
    });
    return result.data;
  }

  async createFolder(folderData: Partial<any>): Promise<any> {
    return await this.defaultService.create(this.FOLDER_TABLE, folderData);
  }

  async updateFolder(
    id: number,
    folderData: Partial<any>,
  ): Promise<any | undefined> {
    try {
      const updatedFolder = await this.defaultService.update(
        this.FOLDER_TABLE,
        id,
        folderData,
      );
      return updatedFolder || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async removeFolder(id: number): Promise<void> {
    await this.defaultService.delete(this.FOLDER_TABLE, id);
  }

  /**
   * 保存上传的文件
   * @param filename 文件名
   * @param buffer 文件内容缓冲区
   * @param folderId 文件夹ID（可选）
   * @returns 保存的文件信息
   */
  async saveUploadedFile(filename: string, buffer: Buffer, folderId?: number): Promise<any> {
    // 生成唯一的文件名以避免冲突
    const uniqueFilename = `${Date.now()}-${filename}`;
    const filePath = join(this.UPLOAD_DIR, uniqueFilename);
    
    // 将文件写入磁盘
    const writeStream = createWriteStream(filePath);
    buffer.forEach(chunk => writeStream.write(chunk));
    writeStream.end();
    
    // 创建文件记录
    const fileRecord = await this.createFile({
      name: filename,
      path: filePath,
      size: buffer.length,
      folderId: folderId || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    
    return fileRecord;
  }
}