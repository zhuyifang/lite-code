import * as bcrypt from 'bcrypt';

/**
 * 密码工具类
 * 提供密码加密和验证功能
 */
export class PasswordUtil {
  private static readonly SALT_ROUNDS = 10;

  /**
   * 对密码进行哈希加密
   * @param password 明文密码
   * @returns 加密后的密码
   */
  static async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * 验证明文密码与哈希密码是否匹配
   * @param plainPassword 明文密码
   * @param hashedPassword 哈希密码
   * @returns 是否匹配
   */
  static async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
}