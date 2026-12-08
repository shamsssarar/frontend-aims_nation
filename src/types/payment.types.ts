export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED";

export interface Payment {
  id: string;
  amount: number;
  status: PaymentStatus;
  createdAt: string;
  courseId: string;
  transactionId?: string | null;
  paymentMethod?: string | null;
  course?: {
    id: string;
    title: string;
  } | null;
  student?: {
    id: string;
    user: {
      id: string;
      name: string;
      email: string;
      image?: string | null;
    };
  } | null;
}
