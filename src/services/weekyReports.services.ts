import { httpClient } from "@/lib/axios/httpClient";

export interface SubmitWeeklyReportPayload {
  studentId: string;
  courseId: string;
  weekStartDate: string;
  daysPresent: number;
  daysAbsent: number;
  examScore?: number;
  behaviorStatus?: "EXCEPTIONAL" | "NORMAL" | "NEEDS_ATTENTION" | string;
  teacherComments?: string;
}

export interface WeeklyReport {
  id: string;
  studentId: string;
  courseId: string;
  weekStartDate: string;
  daysPresent: number;
  daysAbsent: number;
  examScore?: number | null;
  behaviorStatus?: string | null;
  teacherComments?: string | null;
  createdAt?: string;
  course?: {
    id: string;
    title: string;
  };
  // Per H1: backend trims course-report student PII to { id, user: { name } } (no email)
  student?: {
    id: string;
    user: {
      name: string;
    };
  };
}

export const weeklyReportService = {
  submitWeeklyReport: async (payload: SubmitWeeklyReportPayload) => {
    return httpClient.post<WeeklyReport>("/api/v1/weeklyReports", payload);
  },

  getMyReports: async () => {
    return httpClient.get<WeeklyReport[]>("/api/v1/weeklyReports/my-reports");
  },

  getCourseReports: async (courseId: string) => {
    return httpClient.get<WeeklyReport[]>(
      `/api/v1/weeklyReports/course/${courseId}`,
    );
  },
};
