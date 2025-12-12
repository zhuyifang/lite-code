import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Req,
  Res,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  UseGuards,
  InternalServerErrorException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AuthenticatorService } from '../../common/services/authenticator.service';
import { PasswordUtil } from '../../common/utils/password.util';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { SkipGuards, GuardType } from '../../common/decorators';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authenticatorService: AuthenticatorService,
  ) {}

  @Post('register')
  @SkipGuards(GuardType.ALL)
  async register(
    @Body() body: { email: string; password: string; nickname?: string },
    @Res() res: Response,
  ) {
    const { email, password, nickname } = body;

    if (!email || !password) {
      throw new BadRequestException('邮箱和密码是必需的');
    }

    // 检查用户是否已存在
    const existingUser = await this.authService.findUserByEmail(email);
    if (existingUser) {
      throw new BadRequestException('该邮箱已被注册');
    }

    // 创建新用户
    const user = await this.authService.createUser({
      email,
      password,
      nickname,
    });

    res.status(201).json({
      data: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
      },
      message: '用户注册成功',
    });
  }

  @Post('login')
  @SkipGuards(GuardType.ALL)
  async login(
    @Body() body: { companyCode?: string; email: string; password: string; twoFactorCode?: string },
    @Res() res: Response,
  ) {
    const { companyCode, email, password, twoFactorCode } = body;

    if (!email || !password) {
      throw new BadRequestException('邮箱和密码是必需的');
    }

    // 如果提供了公司编码，则先验证公司编码
    let companyId: number | null = null;
    if (companyCode) {
      const companies = await this.authService.findCompanyByCode(companyCode);
      if (!companies || companies.length === 0) {
        throw new UnauthorizedException('公司编码无效');
      }
      companyId = companies[0].id;
    }

    const user = await this.authService.validateUser(email, password, companyId);

    if (!user) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    // 检查是否启用了双因素认证
    if (user.googleAuthenticatorEnabled) {
      // 如果启用了2FA，需要验证2FA代码
      if (!twoFactorCode) {
        throw new UnauthorizedException('需要提供双因素认证代码');
      }

      const is2FAValid = await this.authService.verify2FAToken(user.id, twoFactorCode);
      if (!is2FAValid) {
        throw new UnauthorizedException('双因素认证代码无效');
      }
    }

    // 生成访问令牌和刷新令牌
    const accessToken = this.authService.generateAccessToken(user);
    const refreshToken = this.authService.generateRefreshToken(user);

    res.json({
      data: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        access_token: accessToken,
        refresh_token: refreshToken,
      },
      message: '登录成功',
    });
  }

  @Post('refresh')
  @SkipGuards(GuardType.ALL)
  async refresh(@Body('refresh_token') refreshToken: string, @Res() res: Response) {
    if (!refreshToken) {
      throw new BadRequestException('刷新令牌是必需的');
    }

    const result = await this.authService.refreshAccessToken(refreshToken);
    
    if (!result) {
      throw new UnauthorizedException('无效的刷新令牌');
    }

    res.json({
      data: {
        access_token: result.accessToken,
      },
      message: 'Token刷新成功',
    });
  }

  @Get('captcha')
  @SkipGuards(GuardType.ALL)
  async getCaptcha(@Req() req: Request, @Res() res: Response) {
    // 生成简单的数学验证码（例如：5 + 3 = ?）
    const num1 = Math.floor(Math.random() * 10);
    const num2 = Math.floor(Math.random() * 10);
    const answer = num1 + num2;
    
    // 在实际应用中，应该将答案存储在会话或缓存中
    // 这里简化处理，仅作为示例
    
    res.json({
      data: {
        question: `${num1} + ${num2} = ?`,
        // 注意：在真实应用中不应该将答案发送给客户端
      },
      message: '获取验证码成功',
    });
  }

  @Post('verify-captcha')
  @SkipGuards(GuardType.ALL)
  async verifyCaptcha(
    @Body('answer') answer: number,
    @Body('expected') expected: number,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // 在实际应用中，应该从会话或缓存中获取预期的答案进行比较
    // 这里简化处理，接收期望值作为参数
    
    if (answer === expected) {
      res.json({
        data: { valid: true },
        message: '验证码验证成功',
      });
    } else {
      res.status(400).json({
        data: { valid: false },
        message: '验证码验证失败',
      });
    }
  }

  @Get('me')
  async getCurrentUser(@Req() req: Request, @Res() res: Response) {
    const user = (req as any).user;
    
    if (!user) {
      throw new UnauthorizedException('未授权访问');
    }

    // 重新获取用户信息以确保是最新的
    const freshUser = await this.authService.findUserById(user.id);
    
    if (!freshUser) {
      throw new NotFoundException('用户不存在');
    }

    res.json({
      data: {
        id: freshUser.id,
        email: freshUser.email,
        nickname: freshUser.nickname,
        company_id: freshUser.company_id,
        department_id: freshUser.department_id,
        role_id: freshUser.role_id,
        created_at: freshUser.created_at,
        updated_at: freshUser.updated_at,
        googleAuthenticatorEnabled: freshUser.googleAuthenticatorEnabled,
      },
      message: '获取当前用户信息成功',
    });
  }

  @Patch('password')
  async changePassword(
    @Body() body: { oldPassword: string; newPassword: string },
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const user = (req as any).user;
    
    if (!user) {
      throw new UnauthorizedException('未授权访问');
    }
    
    const { oldPassword, newPassword } = body;
    
    if (!oldPassword || !newPassword) {
      throw new BadRequestException('旧密码和新密码都是必需的');
    }
    
    // 验证旧密码
    const currentUser = await this.authService.findUserById(user.id);
    if (!currentUser || !(await PasswordUtil.verifyPassword(oldPassword, currentUser.password))) {
      throw new BadRequestException('旧密码不正确');
    }
    
    // 更新密码
    const updatedUser = await this.authService.updateUser(user.id, {
      password: newPassword,
    });
    
    if (!updatedUser) {
      throw new InternalServerErrorException('密码更新失败');
    }

    res.json({
      message: '密码修改成功',
    });
  }

  // Google Authenticator 相关接口
  @Post('2fa/generate')
  async generate2FASecret(@Req() req: Request, @Res() res: Response) {
    // 从请求中获取当前用户
    const user = (req as any).user;
    
    if (!user) {
      throw new UnauthorizedException('未授权访问');
    }

    const secret = this.authService.generateTempSecret(user.id);
    const qrCodeUri = await this.authenticatorService.generateQRCodeUri(
      'LiteCode管理系统',
      user.email,
      secret,
    );

    res.json({
      data: {
        secret,
        qrCodeUri,
      },
      message: '双因素认证密钥生成成功',
    });
  }

  @Post('2fa/verify')
  async verify2FAToken(
    @Body('token') token: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // 从请求中获取当前用户
    const user = (req as any).user;
    
    if (!user) {
      throw new UnauthorizedException('未授权访问');
    }

    if (!token) {
      throw new BadRequestException('令牌是必需的');
    }

    // 获取用户的临时密钥
    const secret = this.authService.getTempSecret(user.id);
    if (!secret) {
      throw new BadRequestException('请先生成双因素认证密钥');
    }

    const isValid = this.authenticatorService.verifyToken(secret, token);

    res.json({
      data: { valid: isValid },
      message: isValid ? '令牌验证成功' : '令牌验证失败',
    });
  }

  @Post('2fa/enable')
  async enable2FA(
    @Body('token') token: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // 从请求中获取当前用户
    const user = (req as any).user;
    
    if (!user) {
      throw new UnauthorizedException('未授权访问');
    }

    if (!token) {
      throw new BadRequestException('令牌是必需的');
    }

    // 获取用户的临时密钥
    const secret = this.authService.getTempSecret(user.id);
    if (!secret) {
      throw new BadRequestException('请先生成双因素认证密钥');
    }

    const isValid = this.authenticatorService.verifyToken(secret, token);

    if (!isValid) {
      throw new BadRequestException('令牌验证失败，无法启用双因素认证');
    }

    // 启用双因素认证
    const updatedUser = await this.authService.enable2FA(user.id, secret);

    if (!updatedUser) {
      throw new InternalServerErrorException('启用双因素认证失败');
    }

    res.json({
      message: '双因素认证已成功启用',
    });
  }

  @Post('2fa/disable')
  async disable2FA(
    @Body('password') password: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // 从请求中获取当前用户
    const user = (req as any).user;
    
    if (!user) {
      throw new UnauthorizedException('未授权访问');
    }

    if (!password) {
      throw new BadRequestException('密码是必需的');
    }

    // 验证密码
    const currentUser = await this.authService.findUserById(user.id);
    if (!currentUser || !(await PasswordUtil.verifyPassword(password, currentUser.password))) {
      throw new BadRequestException('密码不正确');
    }

    const updatedUser = await this.authService.disable2FA(user.id);

    if (!updatedUser) {
      throw new InternalServerErrorException('禁用双因素认证失败');
    }

    res.json({
      message: '双因素认证已成功禁用',
    });
  }
}