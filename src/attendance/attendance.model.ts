import { z } from 'zod';

export const RecordType = z.enum(['entrada', 'salida']);
export const AttendanceStatus = z.enum(['a_tiempo', 'tarde', 'justificado']);

export const AttendanceInput = z.object({
  employeeId: z.number().int().positive(),
  qrTokenId: z.number().int().positive().nullable().optional(),
  recordType: RecordType,
  status: AttendanceStatus,
  notes: z.string().max(500).default(''),
});

export type AttendanceInput = z.infer<typeof AttendanceInput>;

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  qrTokenId: number | null;
  recordType: z.infer<typeof RecordType>;
  status: z.infer<typeof AttendanceStatus>;
  recordedAt: string;
  notes: string;
}
