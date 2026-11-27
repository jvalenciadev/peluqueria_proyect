const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { ValidationPipe } = require('@nestjs/common');
const { Test } = require('@nestjs/testing');
const request = require('supertest');
const { AppModule } = require('../dist/app.module');

describe('Backend SaaS Security & Core (e2e)', () => {
  let app;
  let duenoToken = '';
  let clienteToken = '';

  const NEGOCIO_1 = 'a0000000-0000-0000-0000-000000000001';
  const NEGOCIO_AJENO = 'a0000000-0000-0000-0000-000000000002';

  before(async () => {
    const moduleFixture = await Test.createTestingModule({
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

  after(async () => {
    if (app) await app.close();
  });

  it('GET /api/v1/health debe responder 200', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    assert.equal(res.body.exito, true);
  });

  it('POST /api/v1/auth/login debe rechazar credenciales inválidas (401)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo: 'dueno1@negocio.pe', clave: 'ClaveIncorrecta999' })
      .expect(401);
  });

  it('POST /api/v1/auth/login debe rechazar payload con campos extra (400)', async () => {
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
    assert.ok(duenoToken);

    const resCliente = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo: 'cliente1@correo.pe', clave: 'Cliente2024!' })
      .expect(200);
    clienteToken = resCliente.body.datos.token_acceso;
    assert.ok(clienteToken);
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
