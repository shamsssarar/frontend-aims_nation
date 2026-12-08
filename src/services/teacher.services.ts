// src/services/teacher.services.ts
import { httpClient } from "@/lib/axios/httpClient";
import { TeacherCourse } from "@/types/teacher.types";

export interface TeacherAssignedCourse {
  id: string;
  title: string;
  courseFee: number;
}

export interface ActiveTeacher {
  id: string;
  userId?: string;
  name?: string;
  email?: string;
  image?: string | null;
  contactNo?: string | null;
  salary?: number | null;
  bio?: string | null;
  certifications?: string[] | string | null;
  courses?: TeacherAssignedCourse[];
  user?: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
}

export function getTeacherDisplayName(teacher: ActiveTeacher): string {
  return teacher.user?.name || teacher.name || "Unknown Teacher";
}

export function getTeacherDisplayEmail(teacher: ActiveTeacher): string {
  return teacher.user?.email || teacher.email || "";
}

export function getTeacherDisplayImage(
  teacher: ActiveTeacher,
): string | null | undefined {
  return teacher.user?.image ?? teacher.image;
}

export const teacherService = {
  getMyClasses: async () => {
    return httpClient.get<TeacherCourse[]>("/api/v1/teachers/my-classes");
  },

  getAllTeachers: async () => {
    return httpClient.get<ActiveTeacher[]>("/api/v1/teachers");
  },

  updateTeacher: async (
    teacherId: string,
    payload: { contactNo?: string; salary?: number },
  ) => {
    return httpClient.patch<ActiveTeacher>(
      `/api/v1/teachers/${teacherId}`,
      payload,
    );
  },

  assignCourse: async (teacherId: string, courseId: string) => {
    return httpClient.post(`/api/v1/teachers/${teacherId}/assign-course`, {
      courseId,
    });
  },

  unassignCourse: async (teacherId: string, courseId: string) => {
    return httpClient.delete(
      `/api/v1/teachers/${teacherId}/courses/${courseId}`,
    );
  },
};
