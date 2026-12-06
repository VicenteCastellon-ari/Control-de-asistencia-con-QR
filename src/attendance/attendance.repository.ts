import type { Pool } from '../shared/db.ts';
import type { AttendanceInput, AttendanceRecord } from './attendance.model.ts';

type AttendanceRow = {
  id: number;
  employee_id: number;
  qr_token_id: number | null;
  record_type: 'entrada' | 'salida';
  status: 'a_tiempo' | 'tarde' | 'justificado';
  recorded_at: Date;
  notes: string;
};

const COLUMNS = 'id, employee_id, qr_token_id, record_type, status, recorded_at, notes';

function toAttendance(row: AttendanceRow): AttendanceRecord {
  return {
    id: row.id,
    employeeId: row.employee_id,
    qrTokenId: row.qr_token_id,
    recordType: row.record_type,
    status: row.status,
    recordedAt: row.recorded_at.toISOString(),
    notes: row.notes,
  };
}

export function createAttendanceRepository(pool: Pool) {
  return {
    async list(): Promise<AttendanceRecord[]> {
      const { rows } = await pool.query<AttendanceRow>(
        `SELECT ${COLUMNS} FROM attendance_records ORDER BY recorded_at DESC, id DESC LIMIT 500`,
      );
      return rows.map(toAttendance);
    },

    async findById(id: number): Promise<AttendanceRecord | null> {
      const { rows } = await pool.query<AttendanceRow>(
        `SELECT ${COLUMNS} FROM attendance_records WHERE id = $1`,
        [id],
      );
      const row = rows[0];
      return row ? toAttendance(row) : null;
    },

    async create(input: AttendanceInput): Promise<AttendanceRecord> {
      const { rows } = await pool.query<AttendanceRow>(
        `INSERT INTO attendance_records (employee_id, qr_token_id, record_type, status, notes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${COLUMNS}`,
        [input.employeeId, input.qrTokenId ?? null, input.recordType, input.status, input.notes],
      );
      return toAttendance(rows[0]!);
    },

    async update(id: number, input: AttendanceInput): Promise<AttendanceRecord | null> {
      const { rows } = await pool.query<AttendanceRow>(
        `UPDATE attendance_records
         SET employee_id = $2, qr_token_id = $3, record_type = $4, status = $5, notes = $6
         WHERE id = $1
         RETURNING ${COLUMNS}`,
        [id, input.employeeId, input.qrTokenId ?? null, input.recordType, input.status, input.notes],
      );
      const row = rows[0];
      return row ? toAttendance(row) : null;
    },

    async remove(id: number): Promise<boolean> {
      const result = await pool.query('DELETE FROM attendance_records WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    },
  };
}

export type AttendanceRepository = ReturnType<typeof createAttendanceRepository>;
