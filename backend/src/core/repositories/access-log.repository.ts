import { AccessLogEntity } from '../entities/access-log.entity';

export interface FindAccessLogsOptions {
  tenantId: string;
  memberId?: string;
  doorId?: string;
  granted?: boolean;
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
}

export abstract class AccessLogRepository {
  abstract findAll(options: FindAccessLogsOptions): Promise<{ items: AccessLogEntity[]; total: number }>;
  abstract save(log: AccessLogEntity): Promise<AccessLogEntity>;
  abstract countTodayByMember(memberId: string): Promise<number>;
}
