export interface Employee {
  id: number;
  code: string;
  full_name: string;
  email: string;
  department_id: number;
  active: boolean;
  created_at: string;
}

export interface CreateEmployeeDto {
  code: string;
  full_name: string;
  email: string;
  department_id: number;
}
