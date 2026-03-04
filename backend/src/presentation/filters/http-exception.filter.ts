import {
  ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { DomainException } from '../../core/exceptions/domain.exception';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code = 'INTERNAL_ERROR';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      message = typeof body === 'string' ? body : (body as any).message ?? message;
      code = (body as any).error ?? 'HTTP_EXCEPTION';
    } else if (exception instanceof DomainException) {
      // Map domain exceptions to appropriate HTTP status codes
      const domainStatusMap: Record<string, number> = {
        MEMBER_NOT_FOUND: 404,
        TENANT_NOT_FOUND: 404,
        SUBSCRIPTION_NOT_FOUND: 404,
        SUBSCRIPTION_EXPIRED: 403,
        PLAN_LIMIT_REACHED: 402,
        TENANT_SUSPENDED: 403,
        INVALID_QR_TOKEN: 401,
        DUPLICATE_EMAIL: 409,
      };
      status = domainStatusMap[exception.code] ?? 400;
      message = exception.message;
      code = exception.code;
    } else if (exception instanceof Error) {
      this.logger.error(`Unhandled exception: ${exception.message}`, exception.stack);
    }

    response.status(status).json({
      success: false,
      error: { code, message },
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
