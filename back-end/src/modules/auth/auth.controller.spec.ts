import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthenticatorService } from '../../common/services/authenticator.service';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Response } from 'express';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;
  let authenticatorService: AuthenticatorService;

  const mockResponse = {
    json: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
  } as unknown as Response;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            validateUser: jest.fn(),
            generateAccessToken: jest.fn(),
            generateRefreshToken: jest.fn(),
            refreshAccessToken: jest.fn(),
            findUserById: jest.fn(),
            updateUser: jest.fn(),
            generateTempSecret: jest.fn(),
            getTempSecret: jest.fn(),
            enable2FA: jest.fn(),
            disable2FA: jest.fn(),
            verify2FAToken: jest.fn(),
            findCompanyByCode: jest.fn(),
          },
        },
        {
          provide: AuthenticatorService,
          useValue: {
            generateQRCodeUri: jest.fn(),
            verifyToken: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
    authenticatorService = module.get<AuthenticatorService>(AuthenticatorService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should login successfully and return tokens', async () => {
      const loginDto = {
        email: 'admin@admin.com',
        password: '123456',
        companyCode: 'PLATFORM_ADMIN',
      };

      const mockUser = {
        id: 1,
        email: 'admin@admin.com',
        nickname: 'Admin',
        company_id: 0,
        role_id: 0,
        department_id: null,
        googleAuthenticatorEnabled: false,
      };

      const mockAccessToken = 'access-token';
      const mockRefreshToken = 'refresh-token';

      jest.spyOn(authService, 'findCompanyByCode').mockResolvedValue([{ id: 0 }]);
      jest.spyOn(authService, 'validateUser').mockResolvedValue(mockUser);
      jest.spyOn(authService, 'generateAccessToken').mockReturnValue(mockAccessToken);
      jest.spyOn(authService, 'generateRefreshToken').mockReturnValue(mockRefreshToken);

      await controller.login(loginDto, mockResponse);

      expect(mockResponse.json).toHaveBeenCalledWith({
        data: {
          id: mockUser.id,
          email: mockUser.email,
          nickname: mockUser.nickname,
          access_token: mockAccessToken,
          refresh_token: mockRefreshToken,
        },
        message: '登录成功',
      });
    });

    it('should throw UnauthorizedException when credentials are invalid', async () => {
      const loginDto = {
        email: 'invalid@example.com',
        password: 'wrongpassword',
      };

      jest.spyOn(authService, 'validateUser').mockResolvedValue(null);

      await expect(controller.login(loginDto, mockResponse)).rejects.toThrow(
        new UnauthorizedException('邮箱或密码错误')
      );
    });

    it('should throw UnauthorizedException when company code is invalid', async () => {
      const loginDto = {
        email: 'admin@admin.com',
        password: '123456',
        companyCode: 'INVALID_CODE',
      };

      jest.spyOn(authService, 'findCompanyByCode').mockResolvedValue(undefined);

      await expect(controller.login(loginDto, mockResponse)).rejects.toThrow(
        new UnauthorizedException('公司编码无效')
      );
    });

    it('should require 2FA code when 2FA is enabled', async () => {
      const loginDto = {
        email: 'admin@admin.com',
        password: '123456',
        companyCode: 'PLATFORM_ADMIN',
      };

      const mockUser = {
        id: 1,
        email: 'admin@admin.com',
        nickname: 'Admin',
        company_id: 0,
        role_id: 0,
        department_id: null,
        googleAuthenticatorEnabled: true,
      };

      jest.spyOn(authService, 'findCompanyByCode').mockResolvedValue([{ id: 0 }]);
      jest.spyOn(authService, 'validateUser').mockResolvedValue(mockUser);

      await expect(controller.login(loginDto, mockResponse)).rejects.toThrow(
        new UnauthorizedException('需要提供双因素认证代码')
      );
    });

    it('should validate 2FA code when provided', async () => {
      const loginDto = {
        email: 'admin@admin.com',
        password: '123456',
        companyCode: 'PLATFORM_ADMIN',
        twoFactorCode: '123456',
      };

      const mockUser = {
        id: 1,
        email: 'admin@admin.com',
        nickname: 'Admin',
        company_id: 0,
        role_id: 0,
        department_id: null,
        googleAuthenticatorEnabled: true,
      };

      const mockAccessToken = 'access-token';
      const mockRefreshToken = 'refresh-token';

      jest.spyOn(authService, 'findCompanyByCode').mockResolvedValue([{ id: 0 }]);
      jest.spyOn(authService, 'validateUser').mockResolvedValue(mockUser);
      jest.spyOn(authService, 'verify2FAToken').mockResolvedValue(true);
      jest.spyOn(authService, 'generateAccessToken').mockReturnValue(mockAccessToken);
      jest.spyOn(authService, 'generateRefreshToken').mockReturnValue(mockRefreshToken);

      await controller.login(loginDto, mockResponse);

      expect(mockResponse.json).toHaveBeenCalledWith({
        data: {
          id: mockUser.id,
          email: mockUser.email,
          nickname: mockUser.nickname,
          access_token: mockAccessToken,
          refresh_token: mockRefreshToken,
        },
        message: '登录成功',
      });
    });

    it('should throw UnauthorizedException when 2FA code is invalid', async () => {
      const loginDto = {
        email: 'admin@admin.com',
        password: '123456',
        companyCode: 'PLATFORM_ADMIN',
        twoFactorCode: '000000',
      };

      const mockUser = {
        id: 1,
        email: 'admin@admin.com',
        nickname: 'Admin',
        company_id: 0,
        role_id: 0,
        department_id: null,
        googleAuthenticatorEnabled: true,
      };

      jest.spyOn(authService, 'findCompanyByCode').mockResolvedValue([{ id: 0 }]);
      jest.spyOn(authService, 'validateUser').mockResolvedValue(mockUser);
      jest.spyOn(authService, 'verify2FAToken').mockResolvedValue(false);

      await expect(controller.login(loginDto, mockResponse)).rejects.toThrow(
        new UnauthorizedException('双因素认证代码无效')
      );
    });
  });

  describe('refresh', () => {
    it('should refresh token successfully', async () => {
      const refreshToken = 'valid-refresh-token';
      const newAccessToken = 'new-access-token';

      jest.spyOn(authService, 'refreshAccessToken').mockResolvedValue({
        accessToken: newAccessToken,
      });

      await controller.refresh(refreshToken, mockResponse);

      expect(mockResponse.json).toHaveBeenCalledWith({
        data: {
          access_token: newAccessToken,
        },
        message: 'Token刷新成功',
      });
    });

    it('should throw BadRequestException when refresh token is missing', async () => {
      await expect(controller.refresh('', mockResponse)).rejects.toThrow(
        new BadRequestException('刷新令牌是必需的')
      );
    });

    it('should throw UnauthorizedException when refresh token is invalid', async () => {
      const refreshToken = 'invalid-refresh-token';

      jest.spyOn(authService, 'refreshAccessToken').mockResolvedValue(null);

      await expect(controller.refresh(refreshToken, mockResponse)).rejects.toThrow(
        new UnauthorizedException('无效的刷新令牌')
      );
    });
  });
});