import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function seed(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(`
      INSERT INTO departments (name, location)
      VALUES
        ('Sistemas', 'Piso 2'),
        ('Operaciones', 'Planta Baja'),
        ('Administración', 'Piso 3'),
        ('Logística', 'Depósito A')
      ON CONFLICT (name) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO shifts (name, start_time, end_time, tolerance_minutes)
      VALUES
        ('Mañana', '08:00', '16:00', 10),
        ('Tarde', '14:00', '22:00', 10),
        ('Nocturno', '22:00', '06:00', 15)
      ON CONFLICT (name) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO qr_tokens (token, point_name, active, expires_at)
      VALUES
        ('QR-ENTRADA-PRINCIPAL', 'Entrada Principal', TRUE, NOW() + INTERVAL '365 days'),
        ('QR-TORNIQUETE-NORTE', 'Torniquete Norte', TRUE, NOW() + INTERVAL '365 days')
      ON CONFLICT (token) DO NOTHING;
    `);

    const deptRes = await client.query<{ id: number }>("SELECT id FROM departments ORDER BY id");
    const shiftRes = await client.query<{ id: number }>("SELECT id FROM shifts ORDER BY id");
    const qrRes = await client.query<{ id: number }>("SELECT id FROM qr_tokens ORDER BY id");

    const deptIds = deptRes.rows.map((r) => r.id);
    const shiftIds = shiftRes.rows.map((r) => r.id);
    const qrIds = qrRes.rows.map((r) => r.id);

    for (let i = 1; i <= 100; i++) {
      const code = `EMP-${String(i).padStart(4, "0")}`;
      const fullName = `Empleado Prueba ${i}`;
      const email = `empleado${i}@asistqr.local`;
      const deptId = deptIds[i % deptIds.length];
      await client.query(
        `INSERT INTO employees (code, full_name, email, department_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (code) DO NOTHING`,
        [code, fullName, email, deptId]
      );
    }

    const empRes = await client.query<{ id: number }>("SELECT id FROM employees ORDER BY id");
    const empIds = empRes.rows.map((r) => r.id);

    for (let i = 0; i < empIds.length; i++) {
      const empId = empIds[i];
      const shiftId = shiftIds[i % shiftIds.length];
      await client.query(
        `INSERT INTO employee_shifts (employee_id, shift_id)
         VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [empId, shiftId]
      );
    }

    const countRes = await client.query<{ total: string }>("SELECT COUNT(*) AS total FROM attendance_records");
    const existing = Number(countRes.rows[0].total);
    const toInsert = Math.max(0, 10000 - existing);

    const batchSize = 500;
    const types = ["entrada", "salida"];
    const statuses = ["a_tiempo", "tarde", "justificado"];

    for (let offset = 0; offset < toInsert; offset += batchSize) {
      const size = Math.min(batchSize, toInsert - offset);
      const values: string[] = [];
      const params: unknown[] = [];

      for (let j = 0; j < size; j++) {
        const idx = offset + j;
        const base = j * 5;
        values.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, NOW() - ($${base + 5} || ' minutes')::INTERVAL)`);
        params.push(
          empIds[idx % empIds.length],
          qrIds[idx % qrIds.length],
          types[idx % 2],
          statuses[idx % 3],
          idx * 5
        );
      }

      await client.query(
        `INSERT INTO attendance_records (employee_id, qr_token_id, record_type, status, recorded_at)
         VALUES ${values.join(", ")}`,
        params
      );
    }

    await client.query("COMMIT");
    console.log("Seed completado: 10.000 registros de asistencia disponibles.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});