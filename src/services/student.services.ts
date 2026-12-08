import { httpClient } from "@/lib/axios/httpClient";

export interface SetupStudentPayload {
  schoolGrade: string;
  contactNo?: string;
  address?: string;
  dateOfBirth?: string;
}

export interface UpdateStudentPayload {
  contactNo?: string;
  bloodGroup?: string;
}

export const studentServices = {
  getAllStudents: async () => {
    return httpClient.get<any[]>("/api/v1/students");
  },

  updateStudent: async (studentId: string, payload: UpdateStudentPayload) => {
    return httpClient.patch(`/api/v1/students/${studentId}`, payload);
  },

  createStudentProfile: async (payload: SetupStudentPayload) => {
    return httpClient.post("/api/v1/profiles/setup-student", payload);
  },
};
