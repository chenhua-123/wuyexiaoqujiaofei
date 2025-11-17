import Redis from 'ioredis';
import { config } from '../config';

// 创建Redis客户端
const redis = new Redis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  db: config.redis.db,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

redis.on('connect', () => {
  console.log('Redis连接成功');
});

redis.on('error', (err) => {
  console.error('Redis连接错误:', err);
});

// 缓存工具函数
export class CacheService {
  /**
   * 设置缓存
   */
  static async set(key: string, value: any, ttl?: number): Promise<void> {
    const data = JSON.stringify(value);
    if (ttl) {
      await redis.setex(key, ttl, data);
    } else {
      await redis.set(key, data);
    }
  }

  /**
   * 获取缓存
   */
  static async get<T>(key: string): Promise<T | null> {
    const data = await redis.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  }

  /**
   * 删除缓存
   */
  static async del(key: string): Promise<void> {
    await redis.del(key);
  }

  /**
   * 批量删除缓存（支持通配符）
   */
  static async delPattern(pattern: string): Promise<void> {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  }

  /**
   * 检查key是否存在
   */
  static async exists(key: string): Promise<boolean> {
    const result = await redis.exists(key);
    return result === 1;
  }

  /**
   * 设置过期时间
   */
  static async expire(key: string, seconds: number): Promise<void> {
    await redis.expire(key, seconds);
  }

  /**
   * 获取TTL
   */
  static async ttl(key: string): Promise<number> {
    return await redis.ttl(key);
  }
}

export { redis };
export default redis;
