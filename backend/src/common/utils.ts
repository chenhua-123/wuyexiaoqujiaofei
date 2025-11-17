import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import dayjs from 'dayjs';

/**
 * 密码工具
 */
export class PasswordUtil {
  /**
   * 加密密码
   */
  static async hash(password: string): Promise<string> {
    return await bcrypt.hash(password, 10);
  }

  /**
   * 验证密码
   */
  static async verify(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }
}

/**
 * JWT工具
 */
export class JwtUtil {
  /**
   * 生成访问令牌
   */
  static generateAccessToken(payload: any): string {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
  }

  /**
   * 生成刷新令牌
   */
  static generateRefreshToken(payload: any): string {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.refreshExpiresIn,
    });
  }

  /**
   * 验证令牌
   */
  static verify(token: string): any {
    try {
      return jwt.verify(token, config.jwt.secret);
    } catch (error) {
      return null;
    }
  }

  /**
   * 解码令牌（不验证）
   */
  static decode(token: string): any {
    return jwt.decode(token);
  }
}

/**
 * 响应格式化工具
 */
export class ResponseUtil {
  /**
   * 成功响应
   */
  static success(data: any = null, message: string = '操作成功') {
    return {
      code: 200,
      message,
      data,
      timestamp: Date.now(),
    };
  }

  /**
   * 失败响应
   */
  static error(message: string = '操作失败', code: number = 500, data: any = null) {
    return {
      code,
      message,
      data,
      timestamp: Date.now(),
    };
  }

  /**
   * 分页响应
   */
  static paginate(list: any[], total: number, page: number, pageSize: number) {
    return {
      code: 200,
      message: '查询成功',
      data: {
        list,
        pagination: {
          total,
          page,
          pageSize,
          totalPages: Math.ceil(total / pageSize),
        },
      },
      timestamp: Date.now(),
    };
  }
}

/**
 * 生成唯一编号
 */
export class CodeGenerator {
  /**
   * 生成报修单号：BX202401010001
   */
  static generateRepairNo(): string {
    const date = dayjs().format('YYYYMMDD');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `BX${date}${random}`;
  }

  /**
   * 生成账单号：ZD202401010001
   */
  static generateBillNo(): string {
    const date = dayjs().format('YYYYMMDD');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `ZD${date}${random}`;
  }

  /**
   * 生成缴费单号：JF202401010001
   */
  static generatePaymentNo(): string {
    const date = dayjs().format('YYYYMMDD');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `JF${date}${random}`;
  }

  /**
   * 生成发票号：FP202401010001
   */
  static generateInvoiceNo(): string {
    const date = dayjs().format('YYYYMMDD');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `FP${date}${random}`;
  }

  /**
   * 生成租户代码
   */
  static generateTenantCode(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `T${timestamp}${random}`;
  }
}

/**
 * 日期工具
 */
export class DateUtil {
  /**
   * 获取当前月份：2024-01
   */
  static getCurrentPeriod(): string {
    return dayjs().format('YYYY-MM');
  }

  /**
   * 获取指定月份的开始和结束时间
   */
  static getPeriodRange(period: string): { start: Date; end: Date } {
    const start = dayjs(period, 'YYYY-MM').startOf('month').toDate();
    const end = dayjs(period, 'YYYY-MM').endOf('month').toDate();
    return { start, end };
  }

  /**
   * 计算两个日期之间的天数
   */
  static daysBetween(date1: Date, date2: Date): number {
    return dayjs(date2).diff(dayjs(date1), 'day');
  }

  /**
   * 添加月份
   */
  static addMonths(date: Date, months: number): Date {
    return dayjs(date).add(months, 'month').toDate();
  }

  /**
   * 添加天数
   */
  static addDays(date: Date, days: number): Date {
    return dayjs(date).add(days, 'day').toDate();
  }

  /**
   * 格式化日期
   */
  static format(date: Date, format: string = 'YYYY-MM-DD HH:mm:ss'): string {
    return dayjs(date).format(format);
  }
}

/**
 * 验证工具
 */
export class ValidatorUtil {
  /**
   * 验证手机号
   */
  static isValidPhone(phone: string): boolean {
    return /^1[3-9]\d{9}$/.test(phone);
  }

  /**
   * 验证邮箱
   */
  static isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /**
   * 验证身份证号
   */
  static isValidIdCard(idCard: string): boolean {
    return /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(idCard);
  }
}

/**
 * 计算工具
 */
export class CalculatorUtil {
  /**
   * 计算物业费
   * @param area 面积（平米）
   * @param unitPrice 单价（元/平米/月）
   * @param months 月数
   */
  static calculatePropertyFee(area: number, unitPrice: number, months: number = 1): number {
    return Math.round(area * unitPrice * months * 100) / 100;
  }

  /**
   * 计算水电费
   * @param consumption 用量
   * @param unitPrice 单价
   */
  static calculateUtilityFee(consumption: number, unitPrice: number): number {
    return Math.round(consumption * unitPrice * 100) / 100;
  }

  /**
   * 分转元
   */
  static fenToYuan(fen: number): number {
    return Math.round(fen) / 100;
  }

  /**
   * 元转分
   */
  static yuanToFen(yuan: number): number {
    return Math.round(yuan * 100);
  }
}
