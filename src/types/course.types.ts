import type { PaginationMeta } from "@/lib/axios/httpClient";

export interface Course {
  id: string;
  title: string;
  description?: string | null;
  courseFee: number;
  maxCapacity?: number | null;
  thumbnail?: string | null;
  category?: string | null;
  teacherId?: string | null;
  teacher?: {
    id: string;
    user?: {
      id: string;
      name: string;
      email?: string;
      image?: string | null;
    };
  } | null;
  _count?: {
    enrollments: number;
  };
  createdAt?: string;
}

export interface ICourseQuery {
  searchTerm?: string;
  courseFee?: number;
  maxCapacity?: number;
  teacherId?: string;
  unassigned?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface CreateCoursePayload {
  title: string;
  description?: string;
  courseFee: number;
  maxCapacity?: number;
  teacherId?: string;
}

export interface UpdateCoursePayload {
  title?: string;
  description?: string;
  courseFee?: number;
  maxCapacity?: number;
  teacherId?: string | null;
}

export interface IPaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}
