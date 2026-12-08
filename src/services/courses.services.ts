import { httpClient } from "@/lib/axios/httpClient";
import {
  Course,
  CreateCoursePayload,
  ICourseQuery,
  IPaginatedResponse,
  UpdateCoursePayload,
} from "@/types/course.types";

export const courseService = {
  getAllCourses: async (
    query?: ICourseQuery,
  ): Promise<IPaginatedResponse<Course>> => {
    return httpClient.getPaginated<Course>("/api/v1/courses", {
      params: query
        ? {
            searchTerm: query.searchTerm,
            courseFee: query.courseFee,
            maxCapacity: query.maxCapacity,
            teacherId: query.teacherId,
            unassigned: query.unassigned,
            page: query.page,
            limit: query.limit,
            sortBy: query.sortBy,
            sortOrder: query.sortOrder,
          }
        : undefined,
    });
  },

  getCourseRoster: async (courseId: string) => {
    return httpClient.get<any[]>(`/api/v1/courses/${courseId}/roster`);
  },

  getCourseById: async (courseId: string) => {
    return httpClient.get<Course>(`/api/v1/courses/${courseId}`);
  },

  getPublicSummary: async (courseId: string) => {
    return httpClient.get<Course & { teacherName?: string | null }>(
      `/api/v1/courses/${courseId}/public-summary`,
    );
  },

  createCourse: async (payload: CreateCoursePayload) => {
    return httpClient.post<Course>("/api/v1/courses", payload);
  },

  updateCourse: async (courseId: string, payload: UpdateCoursePayload) => {
    return httpClient.patch<Course>(`/api/v1/courses/${courseId}`, payload);
  },

  assignTeacher: async (courseId: string, teacherId: string | null) => {
    return httpClient.patch<Course>(
      `/api/v1/courses/${courseId}/assign-teacher`,
      { teacherId },
    );
  },

  deleteCourse: async (courseId: string) => {
    return httpClient.delete(`/api/v1/courses/${courseId}`);
  },

  getRecommendations: async (courseId: string) => {
    return httpClient.get<any[]>(`/api/v1/courses/${courseId}/recommendations`);
  },
};
