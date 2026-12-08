"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CheckCircle,
  Search,
  Clock,
  DollarSign,
  Receipt,
  AlertCircle,
  Loader2,
  XCircle,
} from "lucide-react";
import { paymentService } from "@/services/payment.services";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { Payment, PaymentStatus } from "@/types/payment.types";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";

type FilterTab = "ALL" | PaymentStatus;

function getPaymentBadgeClass(status: string) {
  switch (status) {
    case "PAID":
      return "bg-green-50 text-green-700 border-green-200";
    case "PENDING":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "FAILED":
      return "bg-red-50 text-red-700 border-red-200";
    case "CANCELLED":
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export default function FinancialsManagementPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isApprovingId, setIsApprovingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchPayments = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await paymentService.getAllPayments();
      setPayments(Array.isArray(res) ? (res as Payment[]) : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to fetch payments."),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleApprovePayment = async (paymentId: string) => {
    if (isApprovingId) return;
    setIsApprovingId(paymentId);
    setFeedback(null);
    try {
      await paymentService.confirmPayment(paymentId);
      setFeedback({
        type: "success",
        text: "Payment approved and enrollment activated.",
      });
      await fetchPayments();
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to approve payment."),
      });
      // Re-sync in case of 409 concurrent double-confirm or full capacity
      await fetchPayments();
    } finally {
      setIsApprovingId(null);
    }
  };

  const filteredPayments = payments.filter((payment) => {
    if (filter !== "ALL" && payment.status !== filter) return false;

    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      return (
        payment.id?.toLowerCase().includes(query) ||
        payment.status?.toLowerCase().includes(query) ||
        payment.transactionId?.toLowerCase().includes(query) ||
        payment.student?.user?.name?.toLowerCase().includes(query)
      );
    }

    return true;
  });

  const totalRevenue = payments
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const pendingCount = payments.filter((p) => p.status === "PENDING").length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Financial Hub</h1>
          <p className="text-muted-foreground mt-2">
            Manage student invoices, track revenue, and approve manual payments.
          </p>
        </div>

        <div className="flex gap-4">
          <Card className="bg-green-50/50 border-green-100">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-green-100 text-green-700 rounded-full">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Collected Revenue
                </p>
                <h3 className="text-xl font-bold text-green-700">
                  ৳ {totalRevenue.toLocaleString()}
                </h3>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-amber-50/50 border-amber-100">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-full">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Pending Invoices
                </p>
                <h3 className="text-xl font-bold text-amber-700">
                  {pendingCount}
                </h3>
              </div>
            </CardContent>
          </Card>
        </div>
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

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col lg:flex-row justify-between gap-4 items-center">
            <div className="flex flex-wrap bg-slate-100 p-1 rounded-lg w-full lg:w-auto">
              {(["ALL", "PENDING", "PAID", "FAILED", "CANCELLED"] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilter(tab)}
                    className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-xs sm:text-sm font-medium transition-all ${
                      filter === tab
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {tab === "ALL"
                      ? "All"
                      : tab.charAt(0) + tab.slice(1).toLowerCase()}
                  </button>
                ),
              )}
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by invoice, student, or tx ID..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice ID</TableHead>
                <TableHead>Student Name</TableHead>
                <TableHead>Payment Date</TableHead>
                <TableHead>Payment Details</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <AiMSNationInlineLoader />
                  </TableCell>
                </TableRow>
              ) : filteredPayments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-32 text-center text-muted-foreground"
                  >
                    <Receipt className="h-10 w-10 text-slate-200 mx-auto mb-2" />
                    No invoices found for this filter.
                  </TableCell>
                </TableRow>
              ) : (
                filteredPayments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-medium text-xs font-mono text-slate-500">
                      {payment.id.split("-")[0].toUpperCase()}
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {/* H8 compliant: reads only student.user.name */}
                      {payment.student?.user?.name || "Unknown Student"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(payment.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {payment.transactionId ? (
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-700 uppercase">
                            {payment.paymentMethod}
                          </span>
                          <span className="text-xs font-mono text-slate-500">
                            {payment.transactionId}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {payment.paymentMethod || "Manual / Cash"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold">
                      ৳ {payment.amount?.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPaymentBadgeClass(payment.status)}`}
                      >
                        {payment.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {payment.status === "PENDING" ? (
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          disabled={isApprovingId === payment.id}
                          onClick={() => handleApprovePayment(payment.id)}
                        >
                          {isApprovingId === payment.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <CheckCircle className="mr-2 h-4 w-4" /> Approve
                            </>
                          )}
                        </Button>
                      ) : payment.status === "PAID" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled
                          className="text-green-700 border-green-200 bg-green-50/30"
                        >
                          <CheckCircle className="mr-2 h-4 w-4" /> Cleared
                        </Button>
                      ) : (
                        <span className="inline-flex items-center text-xs font-medium text-muted-foreground">
                          <XCircle className="mr-1 h-3.5 w-3.5" />
                          {payment.status === "FAILED" ? "Failed" : "Cancelled"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
