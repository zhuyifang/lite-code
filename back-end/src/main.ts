import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // 设置宽松的 CORS 策略，允许任何来源
  app.enableCors({
    origin: true, // 允许任何来源
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition']
  });

  const port = parseInt(process.env.PORT ?? '3000', 10);
  
  await app.listen(port);
  console.log(`Application is running on port ${port}`);
}
bootstrap();