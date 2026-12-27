import dataSource from '../data-source.js';
import { seedAdmin } from './admin.seeder.js';

// npm run seed (setelah npm run migration:run). Seeder tambahan cukup didaftarkan di sini.
const seeders = [seedAdmin];

await dataSource.initialize();
try {
  for (const seed of seeders) {
    console.log(`[seed] ${await seed(dataSource)}`);
  }
} finally {
  await dataSource.destroy();
}
