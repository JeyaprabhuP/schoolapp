const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: "An error occurred" }));
    throw new Error(error.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// Students
export interface Student {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  class_id?: number | null;
  enrollment_date?: string | null;
  class_name?: string | null;
}

export const studentsApi = {
  list: (classId?: number) =>
    request<Student[]>(`/api/students${classId ? `?class_id=${classId}` : ""}`),
  get: (id: number) => request<Student>(`/api/students/${id}`),
  create: (data: Omit<Student, "id" | "class_name">) =>
    request<Student>("/api/students", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Student>) =>
    request<Student>(`/api/students/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<{ message: string }>(`/api/students/${id}`, { method: "DELETE" }),
};

// Teachers
export interface Teacher {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  subject?: string | null;
}

export const teachersApi = {
  list: () => request<Teacher[]>("/api/teachers"),
  get: (id: number) => request<Teacher>(`/api/teachers/${id}`),
  create: (data: Omit<Teacher, "id">) =>
    request<Teacher>("/api/teachers", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Teacher>) =>
    request<Teacher>(`/api/teachers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<{ message: string }>(`/api/teachers/${id}`, { method: "DELETE" }),
};

// Classes
export interface ClassInfo {
  id: number;
  name: string;
  section?: string | null;
  room_number?: string | null;
  teacher_id?: number | null;
  teacher_name?: string | null;
  student_count: number;
}

export const classesApi = {
  list: () => request<ClassInfo[]>("/api/classes"),
  get: (id: number) => request<ClassInfo>(`/api/classes/${id}`),
  create: (data: Omit<ClassInfo, "id" | "teacher_name" | "student_count">) =>
    request<ClassInfo>("/api/classes", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<ClassInfo>) =>
    request<ClassInfo>(`/api/classes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<{ message: string }>(`/api/classes/${id}`, { method: "DELETE" }),
};

// Attendance
export interface AttendanceRecord {
  id: number;
  student_id: number;
  class_id: number;
  date: string;
  status: string;
  student_name?: string | null;
  class_name?: string | null;
}

export interface AttendanceStats {
  student_id: number;
  student_name: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  attendance_percentage: number;
}

export interface AttendanceBulkCreate {
  class_id: number;
  date: string;
  records: { student_id: number; class_id: number; date: string; status: string }[];
}

export const attendanceApi = {
  list: (classId?: number, date?: string) => {
    const params = new URLSearchParams();
    if (classId) params.set("class_id", String(classId));
    if (date) params.set("attendance_date", date);
    const query = params.toString();
    return request<AttendanceRecord[]>(`/api/attendance${query ? `?${query}` : ""}`);
  },
  mark: (data: AttendanceBulkCreate) =>
    request<AttendanceRecord[]>("/api/attendance", { method: "POST", body: JSON.stringify(data) }),
  getStudentAttendance: (studentId: number) =>
    request<AttendanceRecord[]>(`/api/attendance/student/${studentId}`),
  getStats: (studentId: number) =>
    request<AttendanceStats>(`/api/attendance/stats/${studentId}`),
};

// Performance
export interface PerformanceRecord {
  id: number;
  student_id: number;
  class_id: number;
  subject: string;
  score: number;
  max_score: number;
  exam_type?: string | null;
  date?: string | null;
  remarks?: string | null;
  student_name?: string | null;
  class_name?: string | null;
  percentage: number;
}

export const performanceApi = {
  list: (studentId?: number, classId?: number) => {
    const params = new URLSearchParams();
    if (studentId) params.set("student_id", String(studentId));
    if (classId) params.set("class_id", String(classId));
    const query = params.toString();
    return request<PerformanceRecord[]>(`/api/performance${query ? `?${query}` : ""}`);
  },
  create: (data: Omit<PerformanceRecord, "id" | "student_name" | "class_name" | "percentage">) =>
    request<PerformanceRecord>("/api/performance", { method: "POST", body: JSON.stringify(data) }),
  getStudentPerformance: (studentId: number) =>
    request<PerformanceRecord[]>(`/api/performance/student/${studentId}`),
  getClassPerformance: (classId: number) =>
    request<PerformanceRecord[]>(`/api/performance/class/${classId}`),
  update: (id: number, data: Partial<PerformanceRecord>) =>
    request<PerformanceRecord>(`/api/performance/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<{ message: string }>(`/api/performance/${id}`, { method: "DELETE" }),
};
