import { LoggerService } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export class CustomLogger implements LoggerService {
  private readonly logDir: string;

  constructor() {
    this.logDir = path.join(process.cwd(), 'logs');
    // 确保日志目录存在
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  log(message: string, context?: string) {
    this.writeLog('INFO', message, context);
  }

  error(message: string, trace?: string, context?: string) {
    this.writeLog('ERROR', message, context, trace);
  }

  warn(message: string, context?: string) {
    this.writeLog('WARN', message, context);
  }

  debug(message: string, context?: string) {
    this.writeLog('DEBUG', message, context);
  }

  verbose(message: string, context?: string) {
    this.writeLog('VERBOSE', message, context);
  }

  private writeLog(
    level: string,
    message: string,
    context?: string,
    trace?: string,
  ) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      context: context || 'General',
      message,
      trace: trace || null,
    };

    // 控制台输出
    console.log(`[${timestamp}] ${level} [${context || 'General'}] ${message}`);
    if (trace) {
      console.error(trace);
    }

    // 写入日志文件
    const logFileName = `${new Date().toDateString().replace(/\s+/g, '-')}.log`;
    const logFilePath = path.join(this.logDir, logFileName);

    fs.appendFileSync(logFilePath, JSON.stringify(logEntry) + '\n', {
      encoding: 'utf8',
    });
  }
}
