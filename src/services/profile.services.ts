import { httpClient } from "@/lib/axios/httpClient";

export interface ProfileUser {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  image?: string | null;
  role: "STUDENT" | "TEACHER" | "ADMIN";
}

export interface StudentProfileResponse {
  id?: string;
  userId?: string;
  schoolGrade?: string | null;
  contactNo?: string | null;
  bloodGroup?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
  user: ProfileUser;
  enrollments?: Array<{
    id: string;
    courseId: string;
    status: string;
    course: {
      id: string;
      title: string;
      description?: string | null;
    };
  }>;
}

export interface TeacherProfileResponse {
  id?: string;
  contactNo?: string | null;
  salary?: number | null;
  bio?: string | null;
  user: ProfileUser;
  courses?: Array<{
    id: string;
    title: string;
    description?: string | null;
    _count?: { enrollments: number };
  }>;
}

export interface AdminProfileResponse {
  user: ProfileUser;
}

export type MyProfileResponse =
  | StudentProfileResponse
  | TeacherProfileResponse
  | AdminProfileResponse;

export const profileService = {
  getProfile: async () => {
    return httpClient.get<MyProfileResponse>("/api/v1/profiles/me");
  },

  uploadImage: async (formData: FormData) => {
    // httpClient detects FormData and lets the browser set the multipart boundary
    return httpClient.patch<{ image?: string; user?: ProfileUser }>(
      "/api/v1/profiles/me/image",
      formData,
    );
  },
};
