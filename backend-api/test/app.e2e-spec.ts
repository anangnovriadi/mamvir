import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getDataSourceToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module.js';

// Butuh database yang sudah dimigrasi (npm run migration:run) dan admin dari npm run seed.
describe('Auth dan Users (e2e)', () => {
  let app: INestApplication<App>;
  const email = `e2e-${Date.now()}@mamvir.test`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app
      .get<DataSource>(getDataSourceToken())
      .query('DELETE FROM users WHERE email = ?', [email]);
    await app.close();
  });

  it('register, login, lalu memanggil route yang dilindungi', async () => {
    const server = app.getHttpServer();

    const registered = await request(server)
      .post('/api/auth/register')
      .send({ name: 'E2E', email, password: 'Senja#Biru27' })
      .expect(201);
    expect(registered.body.user).toMatchObject({ email, role: 'user' });
    expect(registered.body.expiresIn).toBe(12 * 60 * 60);

    await request(server)
      .post('/api/auth/register')
      .send({ name: 'E2E', email, password: 'Senja#Biru27' })
      .expect(409);

    const login = await request(server)
      .post('/api/auth/login')
      .send({ email: email.toUpperCase(), password: 'Senja#Biru27' })
      .expect(200);

    const token = login.body.accessToken as string;
    await request(server)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ body }) => expect(body.email).toBe(email));

    // dashboard mahasiswa hanya berisi data miliknya
    await request(server)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.role).toBe('user');
        expect(body.stats).toMatchObject({
          pending: 0,
          inProgress: 0,
          unpaidAmount: 0,
        });
        expect(body).not.toHaveProperty('monthlyRevenue');
      });

    // role user tidak boleh melihat daftar user
    await request(server)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
    await request(server).get('/api/users').expect(401);
  });

  it('role tidak bisa disisipkan saat register', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'X',
        email: `x-${email}`,
        password: 'Senja#Biru27',
        role: 'admin',
      })
      .expect(400);
  });
});
