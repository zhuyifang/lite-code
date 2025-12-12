export const appConfig = {
  // 文件上传配置
  fileUpload: {
    // 上传目录
    uploadDir: 'uploads',
    
    // 支持的文件类型
    allowedMimeTypes: [
      // 图片
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'image/bmp',
      'image/tiff',
      
      // 音频
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/ogg',
      'audio/aac',
      'audio/flac',
      'audio/x-m4a',
      
      // 视频
      'video/mp4',
      'video/mpeg',
      'video/ogg',
      'video/webm',
      'video/quicktime',
      'video/x-msvideo',
      'video/x-flv',
      'video/3gpp',
      
      // 压缩包
      'application/zip',
      'application/x-rar-compressed',
      'application/x-tar',
      'application/gzip',
      'application/x-7z-compressed',
      'application/x-bzip',
      'application/x-bzip2',
    ],
    
    // 支持的文件扩展名
    allowedExtensions: ['.apk', '.ipa'],
  },
};