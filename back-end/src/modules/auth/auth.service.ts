import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DefaultService } from '../default/default.service';
import { AuthenticatorService } from '../../common/services/authenticator.service';
import { PasswordUtil } from '../../common/utils/password.util';

@Injectable()
export class AuthService {
  private readonly USER_TABLE = 'sys_users';
  private readonly COMPANY_TABLE = 'sys_companies';
  // 存储用户临时密钥的Map（在实际生产环境中应使用Redis等缓存）
  private tempSecrets: Map<number, string> = new Map();

  constructor(
    private defaultService: DefaultService,
    private authenticatorService: AuthenticatorService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string, companyId?: number | null): Promise<any | null> {
    // 构建查询条件
    const whereCondition: any = { email };
    if (companyId) {
      whereCondition.company_id = companyId;
    }

    const users = await this.defaultService.findAll(this.USER_TABLE, {
      where: whereCondition,
    });
    
    if (users.data.length === 0) {
      return null;
    }

    const user = users.data[0];

    if (user && (await PasswordUtil.verifyPassword(password, user.password))) {
      // 更新最后登录时间
      user.lastLogin = new Date();
      await this.defaultService.update(this.USER_TABLE, user.id, {
        last_login: user.lastLogin,
      });
      return user;
    }

    return null;
  }

  async findUserById(id: number): Promise<any | undefined> {
    try {
      const user = await this.defaultService.findOneById(this.USER_TABLE, id);
      
      // 添加临时密钥信息
      if (user) {
        user.tempSecret = this.tempSecrets.get(user.id);
      }
      
      return user || undefined;
    } catch (error) {
      return undefined;
    }
  }

  async findUserByEmail(email: string): Promise<any | undefined> {
    const users = await this.defaultService.findAll(this.USER_TABLE, {
      where: { email },
    });
    
    if (users.data.length > 0) {
      return users.data[0];
    }
    
    return undefined;
  }

  async findCompanyByCode(code: string): Promise<any[] | undefined> {
    try {
      const companies = await this.defaultService.findAll(this.COMPANY_TABLE, {
        where: { code },
      });
      return companies.data;
    } catch (error) {
      return undefined;
    }
  }

  async createUser(userData: Partial<any>): Promise<any> {
    // 对密码进行哈希处理
    if (userData.password) {
      userData.password = await PasswordUtil.hashPassword(userData.password);
    }

    return await this.defaultService.create(this.USER_TABLE, userData);
  }

  async updateUser(
    id: number,
    userData: Partial<any>,
  ): Promise<any | undefined> {
    // 如果密码被更新，则对其进行哈希处理
    if (userData.password) {
      userData.password = await PasswordUtil.hashPassword(userData.password);
    }

    try {
      const updatedUser = await this.defaultService.update(
        this.USER_TABLE,
        id,
        userData,
      );
      return updatedUser;
    } catch (error) {
      return undefined;
    }
  }

  async validateUserById(userId: number): Promise<any | null> {
    return await this.findUserById(userId);
  }

  generateAccessToken(user: any): string {
    const payload = { 
      email: user.email, 
      sub: user.id,
      companyId: user.company_id,
      roleId: user.role_id,
      departmentId: user.department_id
    };
    return this.jwtService.sign(payload);
  }

  generateRefreshToken(user: any): string {
    const payload = { 
      email: user.email, 
      sub: user.id 
    };
    return this.jwtService.sign(payload, { expiresIn: '7d' });
  }

  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string } | null> {
    try {
      const payload = this.jwtService.verify(refreshToken);
      const user = await this.findUserById(payload.sub);
      
      if (!user) {
        return null;
      }

      const accessToken = this.generateAccessToken(user);
      return { accessToken };
    } catch {
      return null;
    }
  }

  generateTempSecret(userId: number): string {
    const secret = this.authenticatorService.generateSecret();
    this.tempSecrets.set(userId, secret);
    return secret;
  }

  getTempSecret(userId: number): string | undefined {
    return this.tempSecrets.get(userId);
  }

  async enable2FA(userId: number, secret: string): Promise<any | undefined> {
    try {
      const user = await this.defaultService.findOneById(this.USER_TABLE, userId);

      if (!user) {
        throw new NotFoundException(`用户ID ${userId} 不存在`);
      }

      const updatedUser = await this.defaultService.update(this.USER_TABLE, userId, {
        googleAuthenticatorSecret: secret,
        googleAuthenticatorEnabled: true,
      });

      // 清除临时密钥
      this.tempSecrets.delete(userId);

      return updatedUser;
    } catch {
      return undefined;
    }
  }

  async disable2FA(userId: number): Promise<any | undefined> {
    try {
      const user = await this.defaultService.findOneById(this.USER_TABLE, userId);

      if (!user) {
        throw new NotFoundException(`用户ID ${userId} 不存在`);
      }

      const updatedUser = await this.defaultService.update(this.USER_TABLE, userId, {
        googleAuthenticatorSecret: null,
        googleAuthenticatorEnabled: false,
      });

      return updatedUser;
    } catch {
      return undefined;
    }
  }

  async verify2FAToken(userId: number, token: string): Promise<boolean> {
    try {
      const user = await this.defaultService.findOneById(this.USER_TABLE, userId);

      if (!user || !user.googleAuthenticatorSecret) {
        return false;
      }

      return this.authenticatorService.verifyToken(
        user.googleAuthenticatorSecret,
        token,
      );
    } catch {
      return false;
    }
  }
}