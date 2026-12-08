// src/services/user.services.ts
import { httpClient } from "@/lib/axios/httpClient";

export type AppUserRole = "ADMIN" | "TEACHER" | "STUDENT";

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: AppUserRole;
  image?: string | null;
  emailVerified?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
}

export const userService = {
  getAllUsers: async () => {
    return httpClient.get<AdminUserRecord[]>("/api/v1/user");
  },

  getUserById: async (id: string) => {
    return httpClient.get<AdminUserRecord>(`/api/v1/user/${id}`);
  },

  createUser: async (payload: { name: string; email: string }) => {
    return httpClient.post<AdminUserRecord>("/api/v1/user", payload);
  },

  updateUser: async (id: string, payload: { name?: string; email?: string }) => {
    return httpClient.patch<AdminUserRecord>(`/api/v1/user/${id}`, payload);
  },

  updateUserRole: async (id: string, role: AppUserRole) => {
    return httpClient.patch<AdminUserRecord>(`/api/v1/user/${id}/role`, {
      role,
    });
  },

  deleteUser: async (id: string) => {
    return httpClient.delete(`/api/v1/user/${id}`);
  },
};
