import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './presentation/filters/http-exception.filter';
import { TransformResponseInterceptor } from './presentation/interceptors/transform-response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Raw body needed for Stripe webhook signature verification
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('BACKEND_PORT', 4000);

  // Global prefix
  app.setGlobalPrefix('api');

  // API versioning
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // CORS
  app.enableCors({
    origin: configService.get('APP_URL', 'http://localhost:3000'),
    credentials: true,
  });

  // Global validation pipe — strips unknown properties and transforms types
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global exception filter — standardises error responses
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global response interceptor — wraps all successful responses
  app.useGlobalInterceptors(new TransformResponseInterceptor());

  // Swagger API docs (disabled in production)
  if (configService.get('NODE_ENV') !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('GymSaaS API')
      .setDescription('Multi-tenant SaaS platform for gyms')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('auth', 'Authentication endpoints')
      .addTag('tenants', 'Tenant management')
      .addTag('members', 'Member management')
      .addTag('plans', 'Membership plans')
      .addTag('subscriptions', 'Member subscriptions')
      .addTag('payments', 'Payment processing')
      .addTag('access', 'QR access control')
      .addTag('classes', 'Class scheduling')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(port);
  console.log(`🏋️  GymSaaS Backend running on port ${port}`);
  console.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
}

bootstrap();
