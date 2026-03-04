import { Injectable, Inject } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.module';

@Injectable()
export class RedisService {
  constructor(@Inject(REDIS_CLIENT) private readonly client: Redis) {}

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  async setJson<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    await this.set(key, JSON.stringify(value), ttlSeconds);
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  }

  // ── Refresh token helpers ────────────────────────────────────────────────

  refreshTokenKey(userId: string, jti: string): string {
    return `refresh_token:${userId}:${jti}`;
  }

  async storeRefreshToken(userId: string, jti: string, ttlSeconds: number): Promise<void> {
    await this.set(this.refreshTokenKey(userId, jti), '1', ttlSeconds);
  }

  async isRefreshTokenValid(userId: string, jti: string): Promise<boolean> {
    return this.exists(this.refreshTokenKey(userId, jti));
  }

  async revokeRefreshToken(userId: string, jti: string): Promise<void> {
    await this.del(this.refreshTokenKey(userId, jti));
  }

  // ── QR token single-use helpers ──────────────────────────────────────────

  qrTokenKey(jti: string): string {
    return `qr_token:${jti}`;
  }

  async storeQrToken(jti: string, memberId: string, ttlSeconds: number): Promise<void> {
    await this.set(this.qrTokenKey(jti), memberId, ttlSeconds);
  }

  async consumeQrToken(jti: string): Promise<string | null> {
    // Atomic: get the value and immediately delete it (single-use)
    const [value] = await this.client.pipeline().get(this.qrTokenKey(jti)).del(this.qrTokenKey(jti)).exec() as [unknown, unknown][];
    return (value as [null | string, string | null])?.[1] ?? null;
  }
}
