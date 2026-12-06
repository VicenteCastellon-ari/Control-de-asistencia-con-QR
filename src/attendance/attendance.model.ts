export type RecordType = "entrada" | "salida";
export type AttendanceStatus = "a_tiempo" | "tarde" | "justificado";

export interface AttendanceRecord {
    id: number;
    employee_id: number;
    qr_token_id: number | null;
    record_type: RecordType;
    status: AttendanceStatus;
    recorded_at: string;
    notes: string;
}

export interface CreateAttendanceDto {
    employee_id: number;
    qr_token_id?: number | null;
    record_type: RecordType;
    status: AttendanceStatus;
    notes?: string;
}

export interface UpdateAttendanceDto {
    record_type?: RecordType;
    status?: AttendanceStatus;
    notes?: string;
}