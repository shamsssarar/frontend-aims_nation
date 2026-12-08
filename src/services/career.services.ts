// src/services/career.services.ts
import { httpClient } from "@/lib/axios/httpClient";

export type CareerStatus = "PENDING" | "REVIEWED" | "REJECTED" | "HIRED";
export type UpdatableCareerStatus = "PENDING" | "REVIEWED" | "REJECTED";

export interface CareerApplication {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  specialty?: string | null;
  experience?: string | null;
  resumeLink?: string | null;
  message?: string | null;
  status: CareerStatus;
  createdAt?: string;
}

export interface HireTeacherResponse {
  teacherName: string;
  email: string;
  temporaryPassword: string;
  requiresPasswordReset?: boolean;
}

export const careerService = {
  getAllApplications: async () => {
    return httpClient.get<CareerApplication[]>("/api/v1/careers");
  },

  getEligibleApplicants: async () => {
    const allApps = await httpClient.get<CareerApplication[]>("/api/v1/careers");
    const list = Array.isArray(allApps) ? allApps : [];
    return list.filter(
      (app) => app.status === "REVIEWED" || app.status === "HIRED",
    );
  },

  updateApplicationStatus: async (
    id: string,
    status: UpdatableCareerStatus,
  ) => {
    return httpClient.patch<CareerApplication>(`/api/v1/careers/${id}/status`, {
      status,
    });
  },

  hireApplicant: async (
    applicationId: string,
    payload: { salary: number; bio?: string },
  ) => {
    return httpClient.post<HireTeacherResponse>(
      `/api/v1/careers/${applicationId}/hire`,
      payload,
    );
  },

  submitApplication: async (payload: {
    name: string;
    email: string;
    phone: string;
    specialty: string;
    experience: string;
    resumeLink: string;
    message?: string;
  }) => {
    return httpClient.post<CareerApplication>("/api/v1/careers/apply", payload);
  },
};
