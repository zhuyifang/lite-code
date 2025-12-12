import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../../modules/auth/auth.service';
import { Reflector } from '@nestjs/core';
import { GuardType } from '../decorators/skip-guard.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private authService: AuthService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 检查是否有 @SkipGuards() 装饰器
    const skipGuards = this.reflector.getAllAndOverride<GuardType[]>('skipGuards', [
      context.getHandler(),
      context.getClass(),
    ]) || [];
    
    // 如果指定了跳过JWT验证，则直接通过
    if (skipGuards.includes(GuardType.JWT) || skipGuards.includes(GuardType.ALL)) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('访问令牌缺失');
    }

    try {
      const payload = this.jwtService.verify(token);
      // 验证用户仍然存在
      const user = await this.authService.validateUserById(payload.sub);
      
      if (!user) {
        throw new UnauthorizedException('用户不存在');
      }
      
      // 将JWT中的额外信息合并到用户对象中
      request.user = {
        ...user,
        company_id: payload.companyId,
        role_id: payload.roleId,
        department_id: payload.departmentId
      };
    } catch (error) {
      throw new UnauthorizedException('访问令牌无效');
    }

    return true;
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}