"use client";

import { useCallback, useEffect, useState } from "react";
import { adminService } from "@/services/admin.services";
import { paymentService } from "@/services/payment.services";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { Payment } from "@/types/payment.types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Users,
  BookOpen,
  Banknote,
  AlertCircle,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState({
    totalStudents: 0,
    totalCourses: 0,
    totalRevenue: 0,
    pendingPaymentsCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [pendingInvoices, setPendingInvoices] = useState<Payment[]>([]);
  const [isApprovingId, setIsApprovingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [analyticsRes, paymentsRes] = await Promise.all([
        adminService.getAnalytics(),
        paymentService.getAllPayments(),
      ]);

      setAnalytics(
        analyticsRes &&
          typeof analyticsRes === "object" &&
          "totalStudents" in analyticsRes
          ? (analyticsRes as typeof analytics)
          : {
              totalStudents: 0,
              totalCourses: 0,
              totalRevenue: 0,
              pendingPaymentsCount: 0,
            },
      );

      const allPayments = Array.isArray(paymentsRes)
        ? (paymentsRes as Payment[])
        : [];
      setPendingInvoices(allPayments.filter((p) => p.status === "PENDING"));
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to load admin dashboard data."),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleApprovePayment = async (paymentId: string) => {
    if (isApprovingId) return;
    setIsApprovingId(paymentId);
    setFeedback(null);
    try {
      await paymentService.confirmPayment(paymentId);
      setFeedback({
        type: "success",
        text: "Payment approved and student enrollment activated.",
      });
      await fetchDashboardData();
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to approve payment."),
      });
      // Refresh in case of 409 concurrent confirm or stale state
      await fetchDashboardData();
    } finally {
      setIsApprovingId(null);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Command Center</h1>
        <p className="text-muted-foreground mt-2">
          Overview of AiMS Nation&apos;s platform health and financials.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-md text-sm flex items-center gap-2 ${
            feedback.type === "error"
              ? "bg-red-50 border border-red-200 text-red-700"
              : "bg-green-50 border border-green-200 text-green-700"
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Active Students
            </CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">
                {analytics.totalStudents}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Courses
            </CardTitle>
            <BookOpen className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">{analytics.totalCourses}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <Banknote className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <div className="text-2xl font-bold text-green-700">
                ৳ {analytics.totalRevenue.toLocaleString()}
              </div>
            )}
          </CardContent>
        </Card>

        <Card
          className={
            analytics.pendingPaymentsCount > 0 && !isLoading
              ? "border-red-200 bg-red-50/50"
              : ""
          }
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle
              className={`text-sm font-medium ${analytics.pendingPaymentsCount > 0 && !isLoading ? "text-red-700" : ""}`}
            >
              Pending Payments
            </CardTitle>
            <AlertCircle
              className={`h-4 w-4 ${analytics.pendingPaymentsCount > 0 && !isLoading ? "text-red-600" : "text-muted-foreground"}`}
            />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div
                className={`text-2xl font-bold ${analytics.pendingPaymentsCount > 0 ? "text-red-700" : ""}`}
              >
                {analytics.pendingPaymentsCount}
              </div>
            )}
            {!isLoading && analytics.pendingPaymentsCount > 0 && (
              <p className="text-xs text-red-600 mt-1">Action required</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold tracking-tight mb-4">
          Action Required: Pending Invoices
        </h2>
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice ID</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Amount Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <AiMSNationInlineLoader />
                  </TableCell>
                </TableRow>
              ) : pendingInvoices.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    All caught up! No pending invoices at this time.
                  </TableCell>
                </TableRow>
              ) : (
                pendingInvoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium text-xs font-mono">
                      {invoice.id.split("-")[0].toUpperCase()}
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {invoice.student?.user?.name || "Unknown Student"}
                    </TableCell>
                    <TableCell className="text-xs uppercase text-muted-foreground">
                      {invoice.paymentMethod || "Manual / Cash"}
                    </TableCell>
                    <TableCell className="font-semibold text-red-600">
                      ৳ {invoice.amount?.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-amber-50 text-amber-700 border-amber-200">
                        PENDING
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        disabled={isApprovingId === invoice.id}
                        onClick={() => handleApprovePayment(invoice.id)}
                      >
                        {isApprovingId === invoice.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <CheckCircle className="mr-2 h-4 w-4" /> Approve
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
