import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import { createPool } from '../../src/shared/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  void 0;
  
}

const pool = createPool(process.env.TEST_DATABASE_URL!);
const app = createApp({ pool });

beforeEach(async () => {
  await pool.query(
    'TRUNCATE attendance_records, qr_tokens, employees, departments RESTART IDENTITY CASCADE',
  );
  await pool.query(
    "INSERT INTO departments (name, location) VALUES ('Sistemas', 'Piso 2')",
  );
  await pool.query(
    "INSERT INTO employees (code, full_name, email, department_id) VALUES ('EMP-0001', 'Ana Pérez', 'ana@asistqr.local', 1)",
  );
  await pool.query(
    "INSERT INTO qr_tokens (token, point_name, active, expires_at) VALUES ('QR-TEST-01', 'Entrada', TRUE, NOW() + INTERVAL '1 day')",
  );
});

afterAll(async () => {
  await pool.end();
});

describe('API /api/attendance', () => {
  it('crea un registro de asistencia y lo devuelve en la lista', async () => {
    const created = await request(app).post('/api/attendance').send({
      employeeId: 1,
      qrTokenId: 1,
      recordType: 'entrada',
      status: 'a_tiempo',
      notes: 'Ingreso normal',
    });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1,
      employeeId: 1,
      qrTokenId: 1,
      recordType: 'entrada',
      status: 'a_tiempo',
      notes: 'Ingreso normal',
    });

    const list = await request(app).get('/api/attendance');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  it('devuelve un registro por id y 404 si no existe', async () => {
    await request(app).post('/api/attendance').send({
      employeeId: 1,
      recordType: 'entrada',
      status: 'a_tiempo',
    });

    const found = await request(app).get('/api/attendance/1');
    expect(found.status).toBe(200);
    expect(found.body.id).toBe(1);

    const missing = await request(app).get('/api/attendance/999');
    expect(missing.status).toBe(404);
  });

  it('rechaza datos inválidos con 400', async () => {
    const res = await request(app).post('/api/attendance').send({
      employeeId: -5,
      recordType: 'invalido',
      status: 'a_tiempo',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos no válidos');
  });

  it('edita un registro existente', async () => {
    await request(app).post('/api/attendance').send({
      employeeId: 1,
      recordType: 'entrada',
      status: 'tarde',
      notes: 'Tráfico',
    });

    const res = await request(app).put('/api/attendance/1').send({
      employeeId: 1,
      recordType: 'entrada',
      status: 'justificado',
      notes: 'Permiso médico',
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'justificado',
      notes: 'Permiso médico',
    });
  });

  it('elimina un registro y luego responde 404', async () => {
    await request(app).post('/api/attendance').send({
      employeeId: 1,
      recordType: 'salida',
      status: 'a_tiempo',
    });

    expect((await request(app).delete('/api/attendance/1')).status).toBe(204);
    expect((await request(app).get('/api/attendance/1')).status).toBe(404);
  });

  it('no permite inyección SQL en notes: se guarda como texto', async () => {
    const malicious = "x'); DROP TABLE attendance_records; --";
    const res = await request(app).post('/api/attendance').send({
      employeeId: 1,
      recordType: 'entrada',
      status: 'a_tiempo',
      notes: malicious,
    });

    expect(res.status).toBe(201);
    expect(res.body.notes).toBe(malicious);
    expect((await request(app).get('/api/attendance')).body).toHaveLength(1);
  });
});
