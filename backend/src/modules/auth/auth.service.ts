import { prisma } from '../../common/database';
import { PasswordUtil, JwtUtil } from '../../common/utils';
import { User, UserRole, UserStatus } from '@prisma/client';
import { BusinessError, UnauthorizedError, NotFoundError } from '../../common/errors';

export class AuthService {
  /**
   * 用户注册
   */
  static async register(data: {
    tenantId: string;
    username: string;
    password: string;
    realName: string;
    phone: string;
    email?: string;
    role?: UserRole;
  }): Promise<User> {
    // 检查用户名是否已存在
    const existingUser = await prisma.user.findUnique({
      where: {
        tenantId_username: {
          tenantId: data.tenantId,
          username: data.username,
        },
      },
    });

    if (existingUser) {
      throw new BusinessError('用户名已存在');
    }

    // 加密密码
    const hashedPassword = await PasswordUtil.hash(data.password);

    // 创建用户
    const user = await prisma.user.create({
      data: {
        tenantId: data.tenantId,
        username: data.username,
        password: hashedPassword,
        realName: data.realName,
        phone: data.phone,
        email: data.email,
        role: data.role || UserRole.STAFF,
        status: UserStatus.ACTIVE,
      },
    });

    // 返回用户信息（不包含密码）
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  /**
   * 用户登录
   */
  static async login(data: {
    username: string;
    password: string;
    tenantCode?: string;
  }): Promise<{ user: Partial<User>; accessToken: string; refreshToken: string }> {
    let user: User | null = null;

    // 如果提供了租户代码，在指定租户下查找用户
    if (data.tenantCode) {
      const tenant = await prisma.tenant.findUnique({
        where: { code: data.tenantCode },
      });

      if (!tenant) {
        throw new NotFoundError('租户不存在');
      }

      user = await prisma.user.findUnique({
        where: {
          tenantId_username: {
            tenantId: tenant.id,
            username: data.username,
          },
        },
        include: {
          tenant: true,
        },
      });
    } else {
      // 超级管理员登录（不需要租户代码）
      const users = await prisma.user.findMany({
        where: {
          username: data.username,
          role: UserRole.SUPER_ADMIN,
        },
        include: {
          tenant: true,
        },
        take: 1,
      });

      user = users[0] || null;
    }

    if (!user) {
      throw new UnauthorizedError('用户名或密码错误');
    }

    // 验证密码
    const isPasswordValid = await PasswordUtil.verify(data.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedError('用户名或密码错误');
    }

    // 检查用户状态
    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedError('账户已被停用');
    }

    // 更新最后登录信息
    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
      },
    });

    // 生成JWT令牌
    const payload = {
      userId: user.id,
      tenantId: user.tenantId,
      username: user.username,
      role: user.role,
    };

    const accessToken = JwtUtil.generateAccessToken(payload);
    const refreshToken = JwtUtil.generateRefreshToken(payload);

    // 返回用户信息（不包含密码）
    const { password, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      accessToken,
      refreshToken,
    };
  }

  /**
   * 刷新令牌
   */
  static async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    const payload = JwtUtil.verify(refreshToken);

    if (!payload) {
      throw new UnauthorizedError('刷新令牌无效或已过期');
    }

    // 验证用户是否仍然存在且状态正常
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedError('用户不存在或已被停用');
    }

    // 生成新的访问令牌
    const newPayload = {
      userId: user.id,
      tenantId: user.tenantId,
      username: user.username,
      role: user.role,
    };

    const accessToken = JwtUtil.generateAccessToken(newPayload);

    return { accessToken };
  }

  /**
   * 修改密码
   */
  static async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('用户不存在');
    }

    // 验证旧密码
    const isPasswordValid = await PasswordUtil.verify(oldPassword, user.password);

    if (!isPasswordValid) {
      throw new BusinessError('原密码错误');
    }

    // 加密新密码
    const hashedPassword = await PasswordUtil.hash(newPassword);

    // 更新密码
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  }

  /**
   * 重置密码
   */
  static async resetPassword(userId: string, newPassword: string): Promise<void> {
    // 加密新密码
    const hashedPassword = await PasswordUtil.hash(newPassword);

    // 更新密码
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  }

  /**
   * 获取用户信息
   */
  static async getUserProfile(userId: string): Promise<Partial<User>> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            code: true,
            subscriptionPlan: true,
            subscriptionEnd: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('用户不存在');
    }

    // 返回用户信息（不包含密码）
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * 更新用户信息
   */
  static async updateProfile(
    userId: string,
    data: {
      realName?: string;
      phone?: string;
      email?: string;
      avatar?: string;
    }
  ): Promise<Partial<User>> {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
    });

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}
