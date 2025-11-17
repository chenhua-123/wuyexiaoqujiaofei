import { prisma } from '../../common/database';
import {
  Payment,
  PaymentMethod,
  PaymentStatus,
  BillStatus,
} from '@prisma/client';
import { CodeGenerator } from '../../common/utils';
import { NotFoundError, BusinessError } from '../../common/errors';
import { WechatPayService } from './wechatpay.service';
import { AlipayService } from './alipay.service';

export class PaymentService {
  /**
   * 创建支付订单
   */
  static async createPayment(data: {
    tenantId: string;
    householdId: string;
    billId?: string;
    amount: number;
    paymentMethod: PaymentMethod;
    paymentChannel?: string;
  }): Promise<{ payment: Payment; paymentData?: any }> {
    const paymentNo = CodeGenerator.generatePaymentNo();

    // 如果是账单支付，验证账单
    if (data.billId) {
      const bill = await prisma.bill.findFirst({
        where: {
          id: data.billId,
          tenantId: data.tenantId,
          householdId: data.householdId,
        },
      });

      if (!bill) {
        throw new NotFoundError('账单不存在');
      }

      if (bill.status === BillStatus.PAID) {
        throw new BusinessError('账单已支付');
      }
    }

    // 创建支付记录
    const payment = await prisma.payment.create({
      data: {
        tenantId: data.tenantId,
        householdId: data.householdId,
        billId: data.billId,
        paymentNo,
        amount: data.amount,
        paymentMethod: data.paymentMethod,
        paymentChannel: data.paymentChannel,
        status: PaymentStatus.PENDING,
      },
    });

    // 根据支付方式调用对应的支付接口
    let paymentData: any = null;

    switch (data.paymentMethod) {
      case PaymentMethod.WECHAT:
        paymentData = await WechatPayService.createPayment(payment);
        break;

      case PaymentMethod.ALIPAY:
        paymentData = await AlipayService.createPayment(payment);
        break;

      case PaymentMethod.BANK_CARD:
        // 银行卡支付需要跳转到银行网关
        // 这里返回支付表单
        break;

      case PaymentMethod.CASH:
        // 现金支付，直接标记为成功
        await this.handlePaymentSuccess(payment.id, null, '现金支付');
        break;
    }

    return { payment, paymentData };
  }

  /**
   * 处理支付成功
   */
  static async handlePaymentSuccess(
    paymentId: string,
    thirdPartyNo?: string | null,
    thirdPartyResponse?: any
  ): Promise<Payment> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { bill: true },
    });

    if (!payment) {
      throw new NotFoundError('支付记录不存在');
    }

    if (payment.status === PaymentStatus.SUCCESS) {
      return payment;
    }

    // 更新支付状态
    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.SUCCESS,
        thirdPartyNo,
        thirdPartyResponse,
        paidAt: new Date(),
      },
    });

    // 如果是账单支付，更新账单状态
    if (payment.billId) {
      await this.updateBillStatus(payment.billId, payment.amount);
    }

    return updatedPayment;
  }

  /**
   * 处理支付失败
   */
  static async handlePaymentFailed(
    paymentId: string,
    thirdPartyResponse?: any
  ): Promise<Payment> {
    const payment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.FAILED,
        thirdPartyResponse,
      },
    });

    return payment;
  }

  /**
   * 更新账单状态
   */
  private static async updateBillStatus(billId: string, paymentAmount: number): Promise<void> {
    const bill = await prisma.bill.findUnique({
      where: { id: billId },
    });

    if (!bill) return;

    const newPaidAmount = Number(bill.paidAmount) + paymentAmount;
    const totalAmount = Number(bill.amount);

    let status = bill.status;

    if (newPaidAmount >= totalAmount) {
      status = BillStatus.PAID;
    } else if (newPaidAmount > 0) {
      status = BillStatus.PARTIAL;
    }

    await prisma.bill.update({
      where: { id: billId },
      data: {
        paidAmount: newPaidAmount,
        status,
        paidAt: status === BillStatus.PAID ? new Date() : null,
      },
    });
  }

  /**
   * 获取支付列表
   */
  static async getPaymentList(params: {
    tenantId: string;
    page: number;
    pageSize: number;
    householdId?: string;
    status?: PaymentStatus;
    paymentMethod?: PaymentMethod;
    startDate?: Date;
    endDate?: Date;
  }) {
    const { tenantId, page, pageSize, householdId, status, paymentMethod, startDate, endDate } = params;
    const skip = (page - 1) * pageSize;

    const where: any = { tenantId };

    if (householdId) where.householdId = householdId;
    if (status) where.status = status;
    if (paymentMethod) where.paymentMethod = paymentMethod;

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [total, list] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          household: true,
          bill: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { total, list, page, pageSize };
  }

  /**
   * 获取支付详情
   */
  static async getPaymentById(paymentId: string, tenantId: string): Promise<Payment> {
    const payment = await prisma.payment.findFirst({
      where: { id: paymentId, tenantId },
      include: {
        household: true,
        bill: true,
      },
    });

    if (!payment) {
      throw new NotFoundError('支付记录不存在');
    }

    return payment as any;
  }

  /**
   * 查询支付状态
   */
  static async queryPaymentStatus(paymentId: string, tenantId: string): Promise<Payment> {
    const payment = await this.getPaymentById(paymentId, tenantId);

    // 如果已经是成功或失败状态，直接返回
    if ([PaymentStatus.SUCCESS, PaymentStatus.FAILED].includes(payment.status)) {
      return payment;
    }

    // 根据支付方式查询第三方支付状态
    let thirdPartyStatus: any = null;

    switch (payment.paymentMethod) {
      case PaymentMethod.WECHAT:
        thirdPartyStatus = await WechatPayService.queryPayment(payment.paymentNo);
        break;

      case PaymentMethod.ALIPAY:
        thirdPartyStatus = await AlipayService.queryPayment(payment.paymentNo);
        break;
    }

    // 根据第三方状态更新本地状态
    if (thirdPartyStatus?.success) {
      await this.handlePaymentSuccess(
        payment.id,
        thirdPartyStatus.transactionId,
        thirdPartyStatus
      );
    } else if (thirdPartyStatus?.failed) {
      await this.handlePaymentFailed(payment.id, thirdPartyStatus);
    }

    return await this.getPaymentById(paymentId, tenantId);
  }

  /**
   * 退款
   */
  static async refundPayment(
    paymentId: string,
    tenantId: string,
    amount?: number,
    reason?: string
  ): Promise<Payment> {
    const payment = await this.getPaymentById(paymentId, tenantId);

    if (payment.status !== PaymentStatus.SUCCESS) {
      throw new BusinessError('只能退款成功的支付');
    }

    const refundAmount = amount || Number(payment.amount);

    // 调用第三方退款接口
    let refundResult: any = null;

    switch (payment.paymentMethod) {
      case PaymentMethod.WECHAT:
        refundResult = await WechatPayService.refundPayment(
          payment.paymentNo,
          payment.thirdPartyNo!,
          refundAmount,
          reason
        );
        break;

      case PaymentMethod.ALIPAY:
        refundResult = await AlipayService.refundPayment(
          payment.thirdPartyNo!,
          refundAmount,
          reason
        );
        break;
    }

    // 更新支付状态
    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.REFUNDED,
        remark: reason,
      },
    });

    // 如果是账单支付，更新账单状态
    if (payment.billId) {
      const bill = await prisma.bill.findUnique({
        where: { id: payment.billId },
      });

      if (bill) {
        const newPaidAmount = Number(bill.paidAmount) - refundAmount;

        await prisma.bill.update({
          where: { id: payment.billId },
          data: {
            paidAmount: Math.max(0, newPaidAmount),
            status: newPaidAmount <= 0 ? BillStatus.UNPAID : BillStatus.PARTIAL,
          },
        });
      }
    }

    return updatedPayment;
  }

  /**
   * 获取支付统计
   */
  static async getPaymentStats(tenantId: string, startDate?: Date, endDate?: Date) {
    const where: any = { tenantId, status: PaymentStatus.SUCCESS };

    if (startDate || endDate) {
      where.paidAt = {};
      if (startDate) where.paidAt.gte = startDate;
      if (endDate) where.paidAt.lte = endDate;
    }

    const stats = await prisma.payment.aggregate({
      where,
      _sum: { amount: true },
      _count: true,
    });

    // 按支付方式统计
    const byMethod = await prisma.payment.groupBy({
      by: ['paymentMethod'],
      where,
      _sum: { amount: true },
      _count: true,
    });

    return {
      totalAmount: stats._sum.amount || 0,
      totalCount: stats._count,
      byMethod: byMethod.map((item) => ({
        method: item.paymentMethod,
        amount: item._sum.amount || 0,
        count: item._count,
      })),
    };
  }
}
