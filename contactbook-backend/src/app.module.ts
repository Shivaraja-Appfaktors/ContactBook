import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import * as Joi from 'joi';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { ContactManagementModule } from './contact-management/contact-management.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { AppLogger } from './common/logger/app-logger.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        DATABASE_URL: Joi.string().required(),
        JWT_ISSUER: Joi.string().required(),
        JWT_AUDIENCE: Joi.string().required(),
        JWT_SECRET: Joi.string().required(),
        JWT_TTL_SECONDS: Joi.number().required(),
        CORS_ALLOWED_ORIGINS: Joi.string().optional(),
        PORT: Joi.number().default(7137),
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
        MOCK_INFRA: Joi.string().optional(),
      }),
      validationOptions: {
        allowUnknown: true,
        abortEarly: true,
      },
    }),
    DatabaseModule,
    HealthModule,
    ContactManagementModule,
  ],
  providers: [
    AppLogger,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
  exports: [AppLogger],
})
export class AppModule {}
