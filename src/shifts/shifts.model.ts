export interface Shift {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  tolerance_minutes: number;
}

export interface CreateShiftDto {
  name: string;
  start_time: string;
  end_time: string;
  tolerance_minutes?: number;
}
