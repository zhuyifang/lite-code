import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { DefaultService } from '../default/default.service';
import { AuthenticatorService } from '../../common/services/authenticator.service';
import { JwtService } from '@nestjs/jwt';
import { PasswordUtil } from '../../common/utils/password.util';

describe('AuthService', () => {
  let service: AuthService;
  let defaultService: DefaultService;
  let authenticatorService: AuthenticatorService;
  let jwtService: JwtService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: DefaultService,
          useValue: {
            findAll: jest.fn(),
            findOneById: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: AuthenticatorService,
          useValue: {
            generateSecret: jest.fn(),
            generateQRCodeUri: jest.fn(),
            verifyToken: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
            verify: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    defaultService = module.get<DefaultService>(DefaultService);
    authenticatorService = module.get<AuthenticatorService>(AuthenticatorService);
    jwtService = module.get<JwtService>(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('should return user when email and password are valid', async () => {
      const email = 'admin@admin.com';
      const password = '123456';
      const hashedPassword = await PasswordUtil.hashPassword(password);
      
      const mockUsers = {
        data: [{
          id: 1,
          email,
          password: hashedPassword,
          company_id: 0,
        }],
      };

      jest.spyOn(defaultService, 'findAll').mockResolvedValue(mockUsers as any);
      jest.spyOn(PasswordUtil, 'verifyPassword').mockResolvedValue(true);
      jest.spyOn(defaultService, 'update').mockResolvedValue({} as any);

      const result = await service.validateUser(email, password);
      
      expect(result).toBeDefined();
      expect(result.email).toBe(email);
      expect(defaultService.findAll).toHaveBeenCalledWith('sys_users', {
        where: { email: email },
      });
    });

    it('should return null when user not found', async () => {
      const email = 'nonexistent@example.com';
      const password = 'wrongpassword';
      
      const mockUsers = {
        data: [],
      };

      jest.spyOn(defaultService, 'findAll').mockResolvedValue(mockUsers as any);

      const result = await service.validateUser(email, password);
      
      expect(result).toBeNull();
    });

    it('should return null when password is invalid', async () => {
      const email = 'admin@admin.com';
      const password = '123456';
      const wrongPassword = 'wrongpassword';
      const hashedPassword = await PasswordUtil.hashPassword(password);
      
      const mockUsers = {
        data: [{
          id: 1,
          email,
          password: hashedPassword,
          company_id: 0,
        }],
      };

      jest.spyOn(defaultService, 'findAll').mockResolvedValue(mockUsers as any);
      jest.spyOn(PasswordUtil, 'verifyPassword').mockResolvedValue(false);

      const result = await service.validateUser(email, wrongPassword);
      
      expect(result).toBeNull();
    });
  });

  describe('generateAccessToken', () => {
    it('should generate access token with correct payload', () => {
      const user = {
        email: 'admin@admin.com',
        id: 1,
        company_id: 0,
        role_id: 0,
        department_id: null,
      };

      const mockToken = 'access-token';
      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);

      const result = service.generateAccessToken(user);
      
      expect(result).toBe(mockToken);
      expect(jwtService.sign).toHaveBeenCalledWith({
        email: user.email,
        sub: user.id,
        companyId: user.company_id,
        roleId: user.role_id,
        departmentId: user.department_id,
      });
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate refresh token with correct payload', () => {
      const user = {
        email: 'admin@admin.com',
        id: 1,
      };

      const mockToken = 'refresh-token';
      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);

      const result = service.generateRefreshToken(user);
      
      expect(result).toBe(mockToken);
      expect(jwtService.sign).toHaveBeenCalledWith(
        { email: user.email, sub: user.id },
        { expiresIn: '7d' }
      );
    });
  });
});