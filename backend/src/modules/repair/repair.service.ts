import { prisma } from '../../common/database';
import {
  Repair,
  RepairCategory,
  Priority,
  RepairStatus,
  WorkOrderAction,
} from '@prisma/client';
import { CodeGenerator } from '../../common/utils';
import { NotFoundError, BusinessError } from '../../common/errors';

export class RepairService {
  /**
   * 创建报修
   */
  static async createRepair(data: {
    tenantId: string;
    communityId: string;
    householdId: string;
    category: RepairCategory;
    title: string;
    description: string;
    location: string;
    images?: string[];
    contactName: string;
    contactPhone: string;
    priority?: Priority;
    appointmentTime?: Date;
  }): Promise<Repair> {
    const repairNo = CodeGenerator.generateRepairNo();

    const repair = await prisma.repair.create({
      data: {
        tenantId: data.tenantId,
        communityId: data.communityId,
        householdId: data.householdId,
        repairNo,
        category: data.category,
        title: data.title,
        description: data.description,
        location: data.location,
        images: data.images || [],
        contactName: data.contactName,
        contactPhone: data.contactPhone,
        priority: data.priority || Priority.NORMAL,
        status: RepairStatus.PENDING,
        appointmentTime: data.appointmentTime,
      },
      include: {
        household: true,
        community: true,
      },
    });

    // 创建工单日志
    await this.createWorkOrderLog({
      tenantId: data.tenantId,
      repairId: repair.id,
      action: WorkOrderAction.CREATE,
      toStatus: RepairStatus.PENDING,
      operatorName: data.contactName,
      remark: '业主创建报修',
    });

    return repair;
  }

  /**
   * 获取报修列表
   */
  static async getRepairList(params: {
    tenantId: string;
    page: number;
    pageSize: number;
    status?: RepairStatus;
    category?: RepairCategory;
    communityId?: string;
    householdId?: string;
    keyword?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const { tenantId, page, pageSize, status, category, communityId, householdId, keyword, startDate, endDate } = params;
    const skip = (page - 1) * pageSize;

    const where: any = { tenantId };

    if (status) where.status = status;
    if (category) where.category = category;
    if (communityId) where.communityId = communityId;
    if (householdId) where.householdId = householdId;

    if (keyword) {
      where.OR = [
        { repairNo: { contains: keyword } },
        { title: { contains: keyword } },
        { location: { contains: keyword } },
        { contactName: { contains: keyword } },
        { contactPhone: { contains: keyword } },
      ];
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [total, list] = await Promise.all([
      prisma.repair.count({ where }),
      prisma.repair.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          household: true,
          community: true,
          assignedTo: {
            select: {
              id: true,
              realName: true,
              phone: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { total, list, page, pageSize };
  }

  /**
   * 获取报修详情
   */
  static async getRepairById(repairId: string, tenantId: string): Promise<Repair> {
    const repair = await prisma.repair.findFirst({
      where: { id: repairId, tenantId },
      include: {
        household: true,
        community: true,
        assignedTo: {
          select: {
            id: true,
            realName: true,
            phone: true,
          },
        },
        logs: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!repair) {
      throw new NotFoundError('报修工单不存在');
    }

    return repair as any;
  }

  /**
   * 派单
   */
  static async assignRepair(
    repairId: string,
    tenantId: string,
    assignedToId: string,
    operatorId: string,
    operatorName: string
  ): Promise<Repair> {
    const repair = await this.getRepairById(repairId, tenantId);

    if (repair.status !== RepairStatus.PENDING) {
      throw new BusinessError('只能派发待处理的工单');
    }

    const updatedRepair = await prisma.repair.update({
      where: { id: repairId },
      data: {
        assignedToId,
        status: RepairStatus.ACCEPTED,
        acceptedAt: new Date(),
      },
    });

    // 创建工单日志
    await this.createWorkOrderLog({
      tenantId,
      repairId,
      action: WorkOrderAction.ASSIGN,
      fromStatus: RepairStatus.PENDING,
      toStatus: RepairStatus.ACCEPTED,
      operatorId,
      operatorName,
      remark: '已派单',
    });

    return updatedRepair;
  }

  /**
   * 接单
   */
  static async acceptRepair(
    repairId: string,
    tenantId: string,
    operatorId: string,
    operatorName: string
  ): Promise<Repair> {
    const repair = await this.getRepairById(repairId, tenantId);

    if (repair.status !== RepairStatus.PENDING && repair.status !== RepairStatus.ACCEPTED) {
      throw new BusinessError('该工单状态无法接单');
    }

    const updatedRepair = await prisma.repair.update({
      where: { id: repairId },
      data: {
        status: RepairStatus.ACCEPTED,
        assignedToId: operatorId,
        acceptedAt: new Date(),
      },
    });

    // 创建工单日志
    await this.createWorkOrderLog({
      tenantId,
      repairId,
      action: WorkOrderAction.ACCEPT,
      fromStatus: repair.status,
      toStatus: RepairStatus.ACCEPTED,
      operatorId,
      operatorName,
      remark: '已接单',
    });

    return updatedRepair;
  }

  /**
   * 开始处理
   */
  static async startRepair(
    repairId: string,
    tenantId: string,
    operatorId: string,
    operatorName: string
  ): Promise<Repair> {
    const repair = await this.getRepairById(repairId, tenantId);

    if (repair.status !== RepairStatus.ACCEPTED) {
      throw new BusinessError('只能开始处理已接单的工单');
    }

    const updatedRepair = await prisma.repair.update({
      where: { id: repairId },
      data: {
        status: RepairStatus.IN_PROGRESS,
        startedAt: new Date(),
      },
    });

    // 创建工单日志
    await this.createWorkOrderLog({
      tenantId,
      repairId,
      action: WorkOrderAction.START,
      fromStatus: RepairStatus.ACCEPTED,
      toStatus: RepairStatus.IN_PROGRESS,
      operatorId,
      operatorName,
      remark: '开始处理',
    });

    return updatedRepair;
  }

  /**
   * 完成工单
   */
  static async completeRepair(
    repairId: string,
    tenantId: string,
    data: {
      solution: string;
      completionImages?: string[];
      cost?: number;
    },
    operatorId: string,
    operatorName: string
  ): Promise<Repair> {
    const repair = await this.getRepairById(repairId, tenantId);

    if (repair.status !== RepairStatus.IN_PROGRESS) {
      throw new BusinessError('只能完成处理中的工单');
    }

    const updatedRepair = await prisma.repair.update({
      where: { id: repairId },
      data: {
        status: RepairStatus.COMPLETED,
        solution: data.solution,
        completionImages: data.completionImages || [],
        cost: data.cost,
        completedAt: new Date(),
      },
    });

    // 创建工单日志
    await this.createWorkOrderLog({
      tenantId,
      repairId,
      action: WorkOrderAction.COMPLETE,
      fromStatus: RepairStatus.IN_PROGRESS,
      toStatus: RepairStatus.COMPLETED,
      operatorId,
      operatorName,
      remark: `工单已完成：${data.solution}`,
      images: data.completionImages,
    });

    return updatedRepair;
  }

  /**
   * 关闭工单
   */
  static async closeRepair(
    repairId: string,
    tenantId: string,
    operatorId: string,
    operatorName: string
  ): Promise<Repair> {
    const repair = await this.getRepairById(repairId, tenantId);

    if (repair.status !== RepairStatus.COMPLETED) {
      throw new BusinessError('只能关闭已完成的工单');
    }

    const updatedRepair = await prisma.repair.update({
      where: { id: repairId },
      data: {
        status: RepairStatus.CLOSED,
        closedAt: new Date(),
      },
    });

    // 创建工单日志
    await this.createWorkOrderLog({
      tenantId,
      repairId,
      action: WorkOrderAction.CLOSE,
      fromStatus: RepairStatus.COMPLETED,
      toStatus: RepairStatus.CLOSED,
      operatorId,
      operatorName,
      remark: '工单已关闭',
    });

    return updatedRepair;
  }

  /**
   * 取消工单
   */
  static async cancelRepair(
    repairId: string,
    tenantId: string,
    reason: string,
    operatorId?: string,
    operatorName?: string
  ): Promise<Repair> {
    const repair = await this.getRepairById(repairId, tenantId);

    if ([RepairStatus.COMPLETED, RepairStatus.CLOSED].includes(repair.status)) {
      throw new BusinessError('已完成或已关闭的工单无法取消');
    }

    const updatedRepair = await prisma.repair.update({
      where: { id: repairId },
      data: {
        status: RepairStatus.CANCELLED,
      },
    });

    // 创建工单日志
    await this.createWorkOrderLog({
      tenantId,
      repairId,
      action: WorkOrderAction.CANCEL,
      fromStatus: repair.status,
      toStatus: RepairStatus.CANCELLED,
      operatorId,
      operatorName: operatorName || '业主',
      remark: `工单已取消：${reason}`,
    });

    return updatedRepair;
  }

  /**
   * 评价工单
   */
  static async rateRepair(
    repairId: string,
    tenantId: string,
    rating: number,
    feedback?: string
  ): Promise<Repair> {
    const repair = await this.getRepairById(repairId, tenantId);

    if (repair.status !== RepairStatus.COMPLETED) {
      throw new BusinessError('只能评价已完成的工单');
    }

    if (rating < 1 || rating > 5) {
      throw new BusinessError('评分必须在1-5之间');
    }

    const updatedRepair = await prisma.repair.update({
      where: { id: repairId },
      data: {
        rating,
        feedback,
        ratedAt: new Date(),
      },
    });

    return updatedRepair;
  }

  /**
   * 创建工单日志
   */
  private static async createWorkOrderLog(data: {
    tenantId: string;
    repairId: string;
    action: WorkOrderAction;
    fromStatus?: RepairStatus;
    toStatus?: RepairStatus;
    operatorId?: string;
    operatorName: string;
    remark?: string;
    images?: string[];
  }) {
    await prisma.workOrderLog.create({
      data: {
        tenantId: data.tenantId,
        repairId: data.repairId,
        action: data.action,
        fromStatus: data.fromStatus,
        toStatus: data.toStatus,
        operatorId: data.operatorId,
        operatorName: data.operatorName,
        remark: data.remark,
        images: data.images || [],
      },
    });
  }

  /**
   * 获取报修统计
   */
  static async getRepairStats(tenantId: string, communityId?: string) {
    const where: any = { tenantId };
    if (communityId) where.communityId = communityId;

    const [
      total,
      pending,
      inProgress,
      completed,
      cancelled,
      avgRating,
    ] = await Promise.all([
      prisma.repair.count({ where }),
      prisma.repair.count({ where: { ...where, status: RepairStatus.PENDING } }),
      prisma.repair.count({ where: { ...where, status: RepairStatus.IN_PROGRESS } }),
      prisma.repair.count({ where: { ...where, status: RepairStatus.COMPLETED } }),
      prisma.repair.count({ where: { ...where, status: RepairStatus.CANCELLED } }),
      prisma.repair.aggregate({
        where: { ...where, rating: { not: null } },
        _avg: { rating: true },
      }),
    ]);

    return {
      total,
      pending,
      inProgress,
      completed,
      cancelled,
      avgRating: avgRating._avg.rating || 0,
      completionRate: total > 0 ? ((completed / total) * 100).toFixed(2) : 0,
    };
  }
}
