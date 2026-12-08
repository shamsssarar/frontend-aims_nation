import { Course } from "./course.types";

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  status: "ACTIVE" | "DROPPED" | "COMPLETED" | string;
  enrollmentDate?: string;
  course: Course;
  student?: {
    id: string;
    contactNo?: string | null;
    schoolGrade?: string | null;
    user: {
      id: string;
      name: string;
      email: string;
      image?: string | null;
    };
  };
}

export interface CreateManualEnrollmentPayload {
  studentId: string;
  courseId: string;
  waiveFee?: boolean;
  paymentMethod?: string;
}

export interface EnrollmentQuery {
  searchTerm?: string;
  studentId?: string;
  courseId?: string;
  status?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
