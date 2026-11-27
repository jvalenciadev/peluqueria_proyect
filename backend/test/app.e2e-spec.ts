import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Backend SaaS Security & Core (e2e)', () => {
  let app: INestApplication<App>;
  let duenoToken = '';
  let clienteToken = '';

  const NEGOCIO_1 = 'a0000000-0000-0000-0000-000000000001';
  const NEGOCIO_AJENO = 'a0000000-0000-0000-0000-000000000002';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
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
    await app.close();
  });

  it('GET /api/v1/health debe responder 200', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body.exito).toBe(true);
  });

  it('POST /api/v1/auth/login debe rechazar credenciales inválidas (401)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo: 'dueno1@negocio.pe', clave: 'ClaveIncorrecta999' })
      .expect(401);
  });

  it('POST /api/v1/auth/login debe rechazar payload malicioso con campos extra (400)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo: 'dueno1@negocio.pe', clave: 'Dueno2024!', es_admin_global: true })
      .expect(400);
  });

  it('POST /api/v1/auth/login debe autenticar Dueño 1 y Cliente 1', async () => {
    const resDueno = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo: 'dueno1@negocio.pe', clave: 'Dueno2024!' })
      .expect(200);
    duenoToken = resDueno.body.datos.token_acceso;
    expect(duenoToken).toBeTruthy();

    const resCliente = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo: 'cliente1@correo.pe', clave: 'Cliente2024!' })
      .expect(200);
    clienteToken = resCliente.body.datos.token_acceso;
    expect(clienteToken).toBeTruthy();
  });

  it('Aislamiento Multi-Tenant: Dueño 1 no puede acceder a otro negocio (403)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/servicios')
      .set('Authorization', `Bearer ${duenoToken}`)
      .set('X-Business-Id', NEGOCIO_AJENO)
      .expect(403);
  });

  it('Aislamiento RBAC: Cliente 1 puede ver su perfil (200) pero no rutas de staff (403)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/clientes/perfil')
      .set('Authorization', `Bearer ${clienteToken}`)
      .set('X-Business-Id', NEGOCIO_1)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/ventas/ordenes')
      .set('Authorization', `Bearer ${clienteToken}`)
      .set('X-Business-Id', NEGOCIO_1)
      .expect(403);
  });

  it('Mail test bloqueado para clientes (403)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/mail/test')
      .set('Authorization', `Bearer ${clienteToken}`)
      .set('X-Business-Id', NEGOCIO_1)
      .send({ to: ['test@example.com'], subject: 'x', text: 'y' })
      .expect(403);
  });
});
