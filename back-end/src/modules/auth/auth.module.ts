import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DefaultModule } from '../default/default.module';
import { AuthenticatorService } from '../../common/services/authenticator.service';

@Module({
  imports: [
    DefaultModule,
    JwtModule.register({
      global: true, // 全局注册JWT模块
      secret: 'lite-code-secret-key', // 在生产环境中应使用环境变量
      signOptions: { expiresIn: '1h' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthenticatorService],
  exports: [AuthService, JwtModule], // 导出AuthService和JwtModule供其他模块使用
})
export class AuthModule {}