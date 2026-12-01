import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { io } from 'socket.io-client';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:3000';
const WEB_URL = process.env.FRONTEND_WEB_URL ?? 'http://localhost:3001';
const NEGOCIO_ID = 'a0000000-0000-0000-0000-000000000001';
const ESTAB_ID = 'b0000000-0000-0000-0000-000000000001';
const BARBERO_1_ID = 'e0000000-0000-0000-0000-000000000002';

async function apiJson(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Origin: WEB_URL,
      ...(options.headers ?? {}),
    },
  });
  const body = res.status === 204 ? null : await res.json();
  return { status: res.status, headers: res.headers, body };
}

test('E2E — Frontend routes & editorial assets render cleanly with HTTP 200', async () => {
  const routes = [
    '/',
    '/explorar',
    '/b/royal-miraflores',
    '/login',
    '/registro',
    '/recuperar-clave',
    '/mi-cuenta',
    '/dashboard',
    '/dashboard/colas',
    '/dashboard/citas',
    '/dashboard/caja',
    '/dashboard/inventario',
    '/dashboard/servicios',
    '/dashboard/empleados',
    '/dashboard/comisiones',
    '/dashboard/reportes',
    '/dashboard/social',
    '/dashboard/configuracion',
    '/superadmin',
    `/pantalla-turnos/${ESTAB_ID}`,
  ];

  for (const route of routes) {
    const res = await fetch(`${WEB_URL}${route}`);
    assert.equal(res.status, 200, `Expected 200 on ${route}, got ${res.status}`);
  }

  for (const img of [
    '/images/hero-atelier.jpg',
    '/images/craft-ritual.jpg',
    '/images/apothecary-shelf.jpg',
    '/images/barber-fade.jpg',
    '/images/salon-lounge.jpg',
  ]) {
    const res = await fetch(`${WEB_URL}${img}`);
    assert.equal(res.status, 200, `Expected 200 on ${img}`);
  }
});

test('E2E — Refresh token rotation, multi-tenant isolation, queue lifecycle & cita', async () => {
  const loginRes = await apiJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ correo: 'dueno1@negocio.pe', clave: 'Dueno2024!' }),
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.headers.get('access-control-allow-origin'), WEB_URL);
  const { token_acceso: initialToken, token_refresco: initialRefresh } = loginRes.body.datos;
  assert.ok(initialToken && initialRefresh);

  // Verify refresh rotation
  const refreshRes = await apiJson('/auth/refrescar-token', {
    method: 'POST',
    body: JSON.stringify({ token_refresco: initialRefresh }),
  });
  assert.equal(refreshRes.status, 200);
  const token = refreshRes.body.datos.token_acceso;
  assert.ok(token);

  // Verify old refresh token cannot be reused
  const reuseRes = await apiJson('/auth/refrescar-token', {
    method: 'POST',
    body: JSON.stringify({ token_refresco: initialRefresh }),
  });
  assert.equal(reuseRes.status, 401);

  const tenantHeaders = {
    Authorization: `Bearer ${token}`,
    'X-Business-Id': NEGOCIO_ID,
  };

  // Verify tenant isolation rejects foreign negocio_id
  const crossTenant = await apiJson('/negocios/actual', {
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Business-Id': 'a0000000-0000-0000-0000-000000000002',
    },
  });
  assert.equal(crossTenant.status, 403);

  // Fetch service
  const srvRes = await apiJson('/servicios', { headers: tenantHeaders });
  assert.equal(srvRes.status, 200);
  const servicioId = srvRes.body.datos[0]?.id;
  assert.ok(servicioId);

  // Create ticket on seeded establishment + barbero1 (tests @IsUUID('all'))
  const createRes = await apiJson('/colas/tickets', {
    method: 'POST',
    headers: {
      ...tenantHeaders,
      'Idempotency-Key': randomUUID(),
    },
    body: JSON.stringify({
      establecimiento_id: ESTAB_ID,
      empleado_id: BARBERO_1_ID,
      servicio_ids: [servicioId],
      nombre_invitado: 'E2E Visitante Final',
      telefono_invitado: '+59170009999',
    }),
  });
  assert.equal(createRes.status, 201, JSON.stringify(createRes.body));
  const ticketId = createRes.body.datos.id;
  assert.ok(ticketId);
  assert.equal(createRes.body.datos.iniciado_en, null);

  // Run full state transitions: llamar -> iniciar -> pausar -> reanudar -> completar
  for (const action of ['llamar', 'iniciar', 'pausar', 'reanudar', 'completar']) {
    const stepRes = await apiJson(`/colas/tickets/${ticketId}/${action}`, {
      method: 'PATCH',
      headers: tenantHeaders,
    });
    assert.equal(stepRes.status, 200, `Expected 200 on ${action}`);
    const t = stepRes.body.datos;
    if (action === 'llamar') {
      assert.ok(t.llamado_en);
      assert.equal(t.iniciado_en, null);
    }
    if (action === 'iniciar') {
      assert.ok(t.iniciado_en);
      assert.equal(t.segundos_pausados, 0);
      assert.ok(Math.abs(Date.now() - Date.parse(t.iniciado_en)) < 10_000);
    }
    if (action === 'pausar') {
      assert.ok(t.pausado_en);
    }
    if (action === 'reanudar') {
      assert.equal(t.pausado_en, null);
      assert.ok(t.segundos_pausados >= 0);
    }
  }

  // Verify public TV board endpoint
  const tvRes = await apiJson(`/colas/establecimiento/${ESTAB_ID}/pantalla-turnos`);
  assert.equal(tvRes.status, 200);
  assert.ok(Array.isArray(tvRes.body.datos.llamados_y_en_atencion));
});

test('E2E — Socket.IO /ws namespace accepts JWT and ws_ticket handshake', async () => {
  const loginRes = await apiJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ correo: 'dueno1@negocio.pe', clave: 'Dueno2024!' }),
  });
  const token = loginRes.body?.datos?.token_acceso;

  const ticketRes = await apiJson('/auth/ws-ticket', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(ticketRes.status, 200);
  const wsTicket = ticketRes.body?.datos?.ticket;
  assert.ok(wsTicket);

  const authSocket = io(`${WS_URL}/ws`, {
    auth: { ticket: wsTicket },
    query: { establecimiento_id: ESTAB_ID },
    transports: ['websocket'],
    reconnection: false,
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      authSocket.disconnect();
      reject(new Error('WS ticket timeout'));
    }, 5000);
    authSocket.on('connect', () => {
      clearTimeout(timer);
      assert.equal(authSocket.connected, true);
      authSocket.disconnect();
      resolve();
    });
    authSocket.on('connect_error', (err) => {
      clearTimeout(timer);
      authSocket.disconnect();
      reject(err);
    });
  });
});
