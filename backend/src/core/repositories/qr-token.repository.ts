import { QrTokenEntity } from '../entities/qr-token.entity';

export abstract class QrTokenRepository {
  abstract findByJti(jti: string): Promise<QrTokenEntity | null>;
  abstract save(token: QrTokenEntity): Promise<QrTokenEntity>;
  abstract update(token: QrTokenEntity): Promise<QrTokenEntity>;
  abstract deleteExpired(): Promise<number>;
}
