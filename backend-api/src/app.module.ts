import { Module } from '@nestjs/common';
import { ConfigModule, type ConfigType } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { StorageModule } from '@nestjs/storage';
import { FileMailTransport, MailModule, SmtpTransport } from '@nestjs/mail';
import { AuthModule } from './auth/auth.module.js';
import { appConfig } from './config/app.config.js';
import { authConfig } from './config/auth.config.js';
import { databaseConfig } from './config/database.config.js';
import { midtransConfig } from './config/midtrans.config.js';
import { googleConfig } from './config/google.config.js';
import { telegramConfig } from './config/telegram.config.js';
import { mailConfig } from './config/mail.config.js';
import {
  createStorageOptions,
  storageConfig,
} from './config/storage.config.js';
import { validateEnv } from './config/env.validation.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { DocumentsModule } from './documents/documents.module.js';
import { DatabaseModule } from './database/database.module.js';
import { FinanceModule } from './finance/finance.module.js';
import { HealthModule } from './health/health.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { InvoicesModule } from './invoices/invoices.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { SchedulesModule } from './schedules/schedules.module.js';
import { ServiceItemsModule } from './service-items/service-items.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { UsersModule } from './users/users.module.js';
import './auth/authentication.types.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        appConfig,
        databaseConfig,
        authConfig,
        storageConfig,
        googleConfig,
        midtransConfig,
        telegramConfig,
        mailConfig,
      ],
      validate: validateEnv,
    }),
    DatabaseModule,
    // urutan penting: authentication dulu (mengisi user), baru authorization
    AuthenticationModule.forRootAsync({
      inject: [authConfig.KEY],
      useFactory: (auth: ConfigType<typeof authConfig>) => ({
        accessToken: { key: auth.jwtSecret, ttl: auth.jwtTtl },
        refreshToken: false,
      }),
    }),
    AuthorizationModule.forRoot(),
    // batas percobaan per IP; dipakai di endpoint masuk, daftar, dan lupa password
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 10 }],
      errorMessage: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
    }),
    ScheduleModule.forRoot(),
    // SMTP bila SMTP_URL diisi; selain itu email disimpan sebagai file .eml di var/mail
    MailModule.forRootAsync({
      inject: [mailConfig.KEY],
      useFactory: (mail: ConfigType<typeof mailConfig>) => ({
        transport: mail.smtpUrl
          ? new SmtpTransport({ url: mail.smtpUrl, pool: true })
          : new FileMailTransport({ directory: 'var/mail' }),
        from: mail.from,
      }),
    }),
    StorageModule.forRootAsync({
      inject: [storageConfig.KEY],
      useFactory: createStorageOptions,
    }),
    HealthModule,
    UsersModule,
    AuthModule,
    ServiceItemsModule,
    OrdersModule,
    InvoicesModule,
    DashboardModule,
    TasksModule,
    DocumentsModule,
    SchedulesModule,
    NotificationsModule,
    FinanceModule,
    PaymentsModule,
    ReviewsModule,
  ],
})
export class AppModule {}
