import { Injectable } from '@nestjs/common';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';

@Injectable()
export class AuthenticatorService {
  generateSecret(): string {
    return authenticator.generateSecret();
  }

  generateToken(secret: string): string {
    return authenticator.generate(secret);
  }

  verifyToken(secret: string, token: string): boolean {
    return authenticator.check(token, secret);
  }

  async generateQRCodeUri(
    serviceName: string,
    account: string,
    secret: string,
  ): Promise<string> {
    const otpAuth = authenticator.keyuri(account, serviceName, secret);
    return await QRCode.toDataURL(otpAuth);
  }
}
