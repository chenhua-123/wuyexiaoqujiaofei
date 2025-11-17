# 开发指南

## 技术栈

### 后端
- **运行时**: Node.js 18+
- **框架**: Express.js
- **语言**: TypeScript
- **数据库**: MySQL 8.0 + Prisma ORM
- **缓存**: Redis 7+
- **认证**: JWT
- **支付**: 微信支付v3、支付宝SDK

### 前端（商家端）
- **框架**: React 18
- **UI库**: Ant Design Pro
- **状态管理**: Redux Toolkit
- **路由**: React Router v6
- **HTTP**: Axios
- **构建**: Vite

### 前端（业主端）
- **框架**: 微信小程序 / H5
- **UI库**: Vant / WeUI
- **HTTP**: Axios

## 开发环境搭建

### 1. 安装依赖

```bash
# 安装Node.js 18+
# 从https://nodejs.org下载安装

# 验证安装
node --version  # v18.0.0+
npm --version   # 9.0.0+
```

### 2. 克隆项目

```bash
git clone https://github.com/your-org/property-saas.git
cd property-saas
```

### 3. 安装依赖

```bash
# 后端
cd backend
npm install

# 前端（商家端）
cd ../frontend
npm install

# 前端（业主端）
cd ../frontend-client
npm install
```

### 4. 配置环境变量

```bash
# 后端
cd backend
cp .env.example .env
# 编辑.env文件，配置数据库等信息
```

### 5. 启动数据库

```bash
# 使用Docker启动MySQL和Redis
docker-compose up -d mysql redis
```

### 6. 数据库迁移

```bash
cd backend

# 运行数据库迁移
npx prisma migrate dev

# 生成Prisma Client
npx prisma generate

# 查看数据库（可选）
npx prisma studio
```

### 7. 启动开发服务器

```bash
# 后端
cd backend
npm run dev

# 前端（另开终端）
cd frontend
npm run dev

# 业主端（另开终端）
cd frontend-client
npm run dev
```

访问：
- 后端API: http://localhost:3000
- 商家端: http://localhost:3001
- 业主端: http://localhost:3002

## 项目结构

```
property-saas/
├── backend/                    # 后端服务
│   ├── src/
│   │   ├── modules/           # 业务模块
│   │   │   ├── tenant/        # 租户管理
│   │   │   ├── auth/          # 认证授权
│   │   │   ├── repair/        # 报修模块
│   │   │   ├── payment/       # 支付模块
│   │   │   └── ...
│   │   ├── common/            # 公共模块
│   │   │   ├── database.ts    # 数据库连接
│   │   │   ├── redis.ts       # Redis客户端
│   │   │   ├── utils.ts       # 工具函数
│   │   │   ├── logger.ts      # 日志
│   │   │   └── errors.ts      # 错误定义
│   │   ├── middleware/        # 中间件
│   │   │   ├── auth.ts        # 认证中间件
│   │   │   ├── tenant.ts      # 租户中间件
│   │   │   ├── errorHandler.ts # 错误处理
│   │   │   └── validator.ts   # 验证中间件
│   │   ├── routes/            # 路由
│   │   ├── config/            # 配置
│   │   └── index.ts           # 入口文件
│   ├── prisma/
│   │   └── schema.prisma      # 数据库Schema
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
├── frontend/                   # 商家端前端
│   ├── src/
│   │   ├── pages/             # 页面
│   │   ├── components/        # 组件
│   │   ├── services/          # API服务
│   │   ├── store/             # Redux store
│   │   ├── utils/             # 工具函数
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
├── frontend-client/            # 业主端前端
│   └── ...
├── docs/                       # 文档
│   ├── API.md                 # API文档
│   ├── DEPLOYMENT.md          # 部署文档
│   └── DEVELOPMENT.md         # 开发文档
├── docker-compose.yml
└── README.md
```

## 代码规范

### TypeScript规范

```typescript
// 使用接口定义类型
interface User {
  id: string;
  username: string;
  realName: string;
}

// 使用类型别名
type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'STAFF';

// 函数应有明确的返回类型
function getUser(id: string): Promise<User | null> {
  // ...
}

// 使用async/await代替Promise链
async function fetchData() {
  try {
    const result = await someAsyncFunction();
    return result;
  } catch (error) {
    logger.error('Error:', error);
    throw error;
  }
}
```

### 命名规范

- **文件名**: kebab-case (tenant-service.ts)
- **类名**: PascalCase (TenantService)
- **函数名**: camelCase (getTenantById)
- **常量**: UPPER_SNAKE_CASE (MAX_RETRY_COUNT)
- **接口**: PascalCase, 以I开头或不加前缀 (User, IUser)

### 注释规范

```typescript
/**
 * 获取租户详情
 * @param tenantId 租户ID
 * @returns 租户对象，如果不存在返回null
 */
async function getTenantById(tenantId: string): Promise<Tenant | null> {
  // 实现...
}
```

## Git工作流

### 分支策略

- `main`: 生产环境分支
- `develop`: 开发分支
- `feature/*`: 功能分支
- `bugfix/*`: Bug修复分支
- `hotfix/*`: 紧急修复分支

### 提交规范

使用[Conventional Commits](https://www.conventionalcommits.org/)：

```bash
# 功能
git commit -m "feat: 添加报修模块"

# 修复
git commit -m "fix: 修复支付回调问题"

# 文档
git commit -m "docs: 更新API文档"

# 样式
git commit -m "style: 格式化代码"

# 重构
git commit -m "refactor: 重构租户服务"

# 性能
git commit -m "perf: 优化查询性能"

# 测试
git commit -m "test: 添加单元测试"

# 构建
git commit -m "build: 更新依赖"

# CI/CD
git commit -m "ci: 添加GitHub Actions"

# 其他
git commit -m "chore: 更新配置文件"
```

## 数据库操作

### 创建迁移

```bash
# 创建新的迁移
npx prisma migrate dev --name add_new_table

# 重置数据库（危险！会删除所有数据）
npx prisma migrate reset

# 应用迁移（生产环境）
npx prisma migrate deploy
```

### Prisma Studio

```bash
# 启动可视化数据库管理工具
npx prisma studio
```

### 数据库查询示例

```typescript
// 查询单条
const user = await prisma.user.findUnique({
  where: { id: userId },
});

// 查询多条
const users = await prisma.user.findMany({
  where: { tenantId },
  skip: (page - 1) * pageSize,
  take: pageSize,
  orderBy: { createdAt: 'desc' },
});

// 创建
const repair = await prisma.repair.create({
  data: {
    tenantId,
    repairNo,
    ...
  },
});

// 更新
const updatedUser = await prisma.user.update({
  where: { id: userId },
  data: { realName: 'New Name' },
});

// 删除
await prisma.user.delete({
  where: { id: userId },
});

// 事务
await prisma.$transaction([
  prisma.payment.create({ ... }),
  prisma.bill.update({ ... }),
]);
```

## 测试

### 单元测试

```bash
# 运行测试
npm test

# 运行测试（监听模式）
npm test -- --watch

# 生成覆盖率报告
npm test -- --coverage
```

### 测试示例

```typescript
import { TenantService } from '../modules/tenant/tenant.service';

describe('TenantService', () => {
  describe('createTenant', () => {
    it('应该成功创建租户', async () => {
      const data = {
        name: '测试租户',
        contactPerson: '张三',
        contactPhone: '13800138000',
        subscriptionPlan: 'BASIC',
      };

      const tenant = await TenantService.createTenant(data);

      expect(tenant).toBeDefined();
      expect(tenant.name).toBe(data.name);
    });
  });
});
```

## API开发指南

### 1. 创建新模块

```bash
# 创建模块目录
mkdir backend/src/modules/example

# 创建服务文件
touch backend/src/modules/example/example.service.ts

# 创建路由文件
touch backend/src/routes/example.routes.ts
```

### 2. 实现服务

```typescript
// backend/src/modules/example/example.service.ts
import { prisma } from '../../common/database';

export class ExampleService {
  static async getList(params: any) {
    // 实现逻辑
  }

  static async getById(id: string) {
    // 实现逻辑
  }

  static async create(data: any) {
    // 实现逻辑
  }
}
```

### 3. 实现路由

```typescript
// backend/src/routes/example.routes.ts
import { Router } from 'express';
import { ExampleService } from '../modules/example/example.service';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const list = await ExampleService.getList(req.query);
  res.json(ResponseUtil.success(list));
}));

export default router;
```

### 4. 注册路由

```typescript
// backend/src/routes/index.ts
import exampleRoutes from './example.routes';

router.use('/examples', exampleRoutes);
```

## 常见问题

### 1. Prisma连接数据库失败

检查DATABASE_URL配置是否正确，确保MySQL服务已启动。

### 2. Redis连接失败

检查Redis服务是否启动，检查REDIS_HOST和REDIS_PORT配置。

### 3. 支付回调接收不到

确保NOTIFY_URL可以公网访问，在本地开发时可以使用ngrok等工具。

### 4. JWT令牌验证失败

检查JWT_SECRET配置，确保前后端使用相同的密钥。

## 调试技巧

### VS Code调试配置

创建`.vscode/launch.json`：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Backend",
      "runtimeArgs": ["-r", "ts-node/register"],
      "args": ["${workspaceFolder}/backend/src/index.ts"],
      "cwd": "${workspaceFolder}/backend",
      "env": {
        "NODE_ENV": "development"
      }
    }
  ]
}
```

### 日志调试

```typescript
import { logger } from '../common/logger';

logger.debug('调试信息', { userId, data });
logger.info('信息', { message });
logger.warn('警告', { warning });
logger.error('错误', { error });
```

## 性能优化

### 1. 数据库查询优化

- 使用索引
- 避免N+1查询
- 使用连接查询代替多次查询
- 使用分页

### 2. 缓存策略

```typescript
// 使用Redis缓存
const cacheKey = `tenant:${tenantId}`;
let tenant = await CacheService.get(cacheKey);

if (!tenant) {
  tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  await CacheService.set(cacheKey, tenant, 300); // 缓存5分钟
}
```

### 3. 异步处理

对于耗时操作，使用消息队列异步处理。

## 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交代码
4. 创建Pull Request

## 资源链接

- [Prisma文档](https://www.prisma.io/docs)
- [Express文档](https://expressjs.com/)
- [TypeScript文档](https://www.typescriptlang.org/docs/)
- [微信支付文档](https://pay.weixin.qq.com/wiki/doc/apiv3/index.shtml)
- [支付宝文档](https://opendocs.alipay.com/)
