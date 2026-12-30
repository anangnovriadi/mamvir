import { DataSource } from 'typeorm';
import { PasswordResetToken } from '../auth/password-reset-token.entity.js';
import { Document } from '../documents/document.entity.js';
import { RescheduleRequest } from '../schedules/reschedule-request.entity.js';
import { ScheduleAvailability } from '../schedules/schedule-availability.entity.js';
import { ScheduleClosure } from '../schedules/schedule-closure.entity.js';
import { Review } from '../reviews/review.entity.js';
import { PaymentTransaction } from '../payments/payment-transaction.entity.js';
import { FinanceEntry } from '../finance/finance-entry.entity.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { OrderMessage } from '../orders/order-message.entity.js';
import { Notification } from '../notifications/notification.entity.js';
import { Order } from '../orders/order.entity.js';
import { Role } from '../roles/role.entity.js';
import { Schedule } from '../schedules/schedule.entity.js';
import { ServiceItem } from '../service-items/service-item.entity.js';
import { Task } from '../tasks/task.entity.js';
import { User } from '../users/user.entity.js';
import { typeOrmOptions } from './typeorm.options.js';

// Dipakai CLI TypeORM (migration:generate, migration:run, migration:revert) dan seeder,
// di luar Nest, jadi .env dibaca sendiri di sini.
try {
  process.loadEnvFile();
} catch {
  // tanpa file .env: pakai environment dari proses (mis. di server)
}

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL belum diatur');

export default new DataSource({
  ...typeOrmOptions(process.env.DATABASE_URL),
  entities: [
    Role,
    User,
    ServiceItem,
    Order,
    OrderMessage,
    Invoice,
    Task,
    Document,
    Schedule,
    Notification,
    FinanceEntry,
    PaymentTransaction,
    Review,
    RescheduleRequest,
    ScheduleAvailability,
    ScheduleClosure,
    PasswordResetToken,
  ],
});
