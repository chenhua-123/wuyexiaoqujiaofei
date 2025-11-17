# API接口文档

## 基本信息

- **Base URL**: `https://api.yourdomain.com/api/v1`
- **认证方式**: JWT Bearer Token
- **Content-Type**: `application/json`

## 认证

大多数API需要在请求头中携带JWT令牌：

```http
Authorization: Bearer <your-access-token>
```

## 响应格式

### 成功响应

```json
{
  "code": 200,
  "message": "操作成功",
  "data": { ... },
  "timestamp": 1703001234567
}
```

### 分页响应

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "list": [...],
    "pagination": {
      "total": 100,
      "page": 1,
      "pageSize": 10,
      "totalPages": 10
    }
  },
  "timestamp": 1703001234567
}
```

### 错误响应

```json
{
  "code": 400,
  "message": "错误信息",
  "timestamp": 1703001234567
}
```

## 错误码

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权（未登录或token无效） |
| 403 | 禁止访问（权限不足） |
| 404 | 资源不存在 |
| 409 | 资源冲突 |
| 422 | 验证错误 |
| 429 | 请求过于频繁 |
| 500 | 服务器内部错误 |

## API接口列表

### 1. 认证模块

#### 1.1 用户注册

```http
POST /auth/register
```

**请求体：**
```json
{
  "tenantId": "租户ID",
  "username": "用户名",
  "password": "密码",
  "realName": "真实姓名",
  "phone": "手机号",
  "email": "邮箱（可选）"
}
```

**响应：**
```json
{
  "code": 200,
  "message": "注册成功",
  "data": {
    "id": "用户ID",
    "username": "用户名",
    "realName": "真实姓名",
    ...
  }
}
```

#### 1.2 用户登录

```http
POST /auth/login
```

**请求体：**
```json
{
  "username": "用户名",
  "password": "密码",
  "tenantCode": "租户代码（可选）"
}
```

**响应：**
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "user": { ... },
    "accessToken": "访问令牌",
    "refreshToken": "刷新令牌"
  }
}
```

#### 1.3 刷新令牌

```http
POST /auth/refresh
```

**请求体：**
```json
{
  "refreshToken": "刷新令牌"
}
```

#### 1.4 获取当前用户信息

```http
GET /auth/profile
Authorization: Bearer <token>
```

#### 1.5 修改密码

```http
POST /auth/change-password
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "oldPassword": "旧密码",
  "newPassword": "新密码"
}
```

### 2. 租户管理

#### 2.1 创建租户（平台管理员）

```http
POST /tenants
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "name": "租户名称",
  "contactPerson": "联系人",
  "contactPhone": "联系电话",
  "contactEmail": "联系邮箱",
  "subscriptionPlan": "BASIC|PROFESSIONAL|ENTERPRISE"
}
```

#### 2.2 获取租户列表

```http
GET /tenants?page=1&pageSize=10&keyword=关键词&status=ACTIVE
Authorization: Bearer <token>
```

#### 2.3 续费

```http
POST /tenants/:id/renew
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "months": 1
}
```

#### 2.4 停用租户

```http
POST /tenants/:id/suspend
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "reason": "停用原因"
}
```

### 3. 报修管理

#### 3.1 创建报修

```http
POST /repairs
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "communityId": "小区ID",
  "householdId": "住户ID",
  "category": "WATER|ELECTRICAL|PLUMBING|...",
  "title": "标题",
  "description": "描述",
  "location": "位置",
  "images": ["图片URL"],
  "contactName": "联系人",
  "contactPhone": "联系电话",
  "priority": "LOW|NORMAL|HIGH|URGENT",
  "appointmentTime": "预约时间（可选）"
}
```

#### 3.2 获取报修列表

```http
GET /repairs?page=1&pageSize=10&status=PENDING&category=WATER&communityId=xxx
Authorization: Bearer <token>
```

**查询参数：**
- `page`: 页码（默认1）
- `pageSize`: 每页数量（默认10）
- `status`: 状态过滤
- `category`: 类型过滤
- `communityId`: 小区过滤
- `householdId`: 住户过滤
- `keyword`: 关键词搜索
- `startDate`: 开始日期
- `endDate`: 结束日期

#### 3.3 派单

```http
POST /repairs/:id/assign
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "assignedToId": "维修人员ID"
}
```

#### 3.4 接单

```http
POST /repairs/:id/accept
Authorization: Bearer <token>
```

#### 3.5 开始处理

```http
POST /repairs/:id/start
Authorization: Bearer <token>
```

#### 3.6 完成工单

```http
POST /repairs/:id/complete
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "solution": "解决方案",
  "completionImages": ["完工照片URL"],
  "cost": 100.00
}
```

#### 3.7 评价工单

```http
POST /repairs/:id/rate
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "rating": 5,
  "feedback": "服务很好"
}
```

### 4. 支付管理

#### 4.1 创建支付订单

```http
POST /payments
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "householdId": "住户ID",
  "billId": "账单ID（可选）",
  "amount": 100.00,
  "paymentMethod": "WECHAT|ALIPAY|BANK_CARD|CASH",
  "paymentChannel": "wechat_jsapi|alipay_web"
}
```

**响应：**
```json
{
  "code": 200,
  "message": "支付订单创建成功",
  "data": {
    "payment": { ... },
    "paymentData": {
      // 微信/支付宝返回的支付参数
      "prepayId": "...",
      ...
    }
  }
}
```

#### 4.2 查询支付状态

```http
GET /payments/:id/status
Authorization: Bearer <token>
```

#### 4.3 退款

```http
POST /payments/:id/refund
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "amount": 100.00,
  "reason": "退款原因"
}
```

### 5. 统计分析

#### 5.1 租户统计

```http
GET /tenants/:id/stats
Authorization: Bearer <token>
```

**响应：**
```json
{
  "code": 200,
  "data": {
    "communities": 5,
    "households": 1200,
    "users": 25,
    "repairs": 450,
    "pendingRepairs": 12,
    "unpaidBills": 88,
    "unpaidBillsAmount": 125600.00
  }
}
```

#### 5.2 报修统计

```http
GET /repairs/stats/overview?communityId=xxx
Authorization: Bearer <token>
```

**响应：**
```json
{
  "code": 200,
  "data": {
    "total": 450,
    "pending": 12,
    "inProgress": 8,
    "completed": 420,
    "cancelled": 10,
    "avgRating": 4.8,
    "completionRate": "93.33"
  }
}
```

## 业主端微信小程序/H5接口

### 1. 微信授权登录

```http
POST /auth/wechat/login
```

**请求体：**
```json
{
  "code": "微信登录code"
}
```

### 2. 绑定住户

```http
POST /households/bind
Authorization: Bearer <token>
```

**请求体：**
```json
{
  "communityId": "小区ID",
  "roomNumber": "房号",
  "ownerName": "业主姓名",
  "ownerPhone": "业主电话",
  "verificationCode": "验证码"
}
```

### 3. 我的报修

```http
GET /repairs/my?page=1&pageSize=10
Authorization: Bearer <token>
```

### 4. 我的账单

```http
GET /bills/my?page=1&pageSize=10&status=UNPAID
Authorization: Bearer <token>
```

### 5. 缴费记录

```http
GET /payments/my?page=1&pageSize=10
Authorization: Bearer <token>
```

## Webhook回调

### 微信支付回调

```http
POST /payments/wechat/notify
```

系统会验证签名并处理支付结果。

### 支付宝回调

```http
POST /payments/alipay/notify
```

系统会验证签名并处理支付结果。

## 测试环境

- **Base URL**: `https://api-test.yourdomain.com/api/v1`
- **测试账号**:
  - 超级管理员: `admin` / `admin123456`
  - 租户管理员: `tenant1` / `123456`

## Postman集合

下载Postman集合文件：[property-saas.postman_collection.json](./property-saas.postman_collection.json)

## SDK

提供以下SDK：
- JavaScript/TypeScript
- Python
- Java
- PHP

示例代码：

```javascript
// JavaScript SDK
import PropertySaaSClient from 'property-saas-sdk';

const client = new PropertySaaSClient({
  baseUrl: 'https://api.yourdomain.com/api/v1',
  accessToken: 'your-token',
});

// 创建报修
const repair = await client.repairs.create({
  communityId: '...',
  householdId: '...',
  category: 'WATER',
  title: '水管漏水',
  description: '厨房水管漏水',
  location: '101室',
  contactName: '张三',
  contactPhone: '13800138000',
});
```

## 限流说明

为保护服务器资源，API实施了限流策略：

- **限制**: 100请求/15分钟/IP
- **超出限制**: 返回429错误
- **建议**: 使用指数退避重试策略

## 更新日志

### v1.0.0 (2024-01-01)
- 初始版本发布
- 支持租户管理、报修、支付等核心功能

### v1.1.0 (规划中)
- 添加消息推送功能
- 添加数据导出功能
- 优化查询性能
