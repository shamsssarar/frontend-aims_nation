// src/services/enrollment.services.ts
import { httpClient } from "@/lib/axios/httpClient";
import {
  CreateManualEnrollmentPayload,
  Enrollment,
  EnrollmentQuery,
} from "@/types/enrollment.types";

export const enrollmentService = {
  getMyEnrollments: async () => {
    return httpClient.get<Enrollment[]>("/api/v1/enrollments/my-courses");
  },

  getAllEnrollments: async (query?: EnrollmentQuery) => {
    return httpClient.getPaginated<Enrollment>("/api/v1/enrollments", {
      params: query ? { ...query } : undefined,
    });
  },

  createEnrollment: async (payload: CreateManualEnrollmentPayload) => {
    return httpClient.post<Enrollment>("/api/v1/enrollments", payload);
  },

  getCourseRoster: async (courseId: string) => {
    return httpClient.get<Enrollment[]>(
      `/api/v1/enrollments/course-roster/${courseId}`,
    );
  },
};
