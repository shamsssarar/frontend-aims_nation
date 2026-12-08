"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { enrollmentService } from "@/services/enrollment.services";
import { paymentService } from "@/services/payment.services";
import { CheckCircle2, Loader2 } from "lucide-react";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const transactionId = searchParams.get("transactionId");

  const [isSyncing, setIsSyncing] = useState(true);
  const [matchedCourseTitle, setMatchedCourseTitle] = useState<string | null>(
    null,
  );
  const [activeCoursesCount, setActiveCoursesCount] = useState<number | null>(
    null,
  );

  useEffect(() => {
    let isMounted = true;

    const refreshStudentState = async () => {
      try {
        const [enrollments, payments] = await Promise.all([
          enrollmentService.getMyEnrollments(),
          paymentService.getMyPayments(),
        ]);

        if (!isMounted) return;

        if (Array.isArray(enrollments)) {
          setActiveCoursesCount(
            enrollments.filter((e: any) => e.status === "ACTIVE").length,
          );
        }

        if (transactionId && Array.isArray(payments)) {
          const matched = (payments as any[]).find(
            (p) => p.transactionId === transactionId,
          );
          if (matched?.course?.title) {
            setMatchedCourseTitle(matched.course.title);
          }
        }
      } catch (err) {
        console.error("Failed to sync enrollment status after payment:", err);
      } finally {
        if (isMounted) setIsSyncing(false);
      }
    };

    refreshStudentState();
    return () => {
      isMounted = false;
    };
  }, [transactionId]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950 p-4 pt-24">
      <div className="max-w-md w-full p-8 bg-white dark:bg-slate-900 rounded-xl shadow-md border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <div className="mx-auto w-14 h-14 bg-green-100 dark:bg-green-950/50 rounded-full flex items-center justify-center">
          <CheckCircle2 className="h-8 w-8 text-[#4b8153]" />
        </div>
        <h1 className="text-3xl font-bold text-[#4b8153]">
          Payment Successful!
        </h1>
        <p className="text-slate-700 dark:text-slate-300 text-sm">
          {matchedCourseTitle
            ? `You are now enrolled in ${matchedCourseTitle}.`
            : "Thank you for enrolling at AiMS Nation."}
        </p>

        {transactionId && (
          <p className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800 py-2 px-3 rounded font-mono">
            Transaction ID: {transactionId}
          </p>
        )}

        {isSyncing ? (
          <div className="flex items-center justify-center gap-2 text-xs text-slate-500 py-1">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4b8153]" />
            Syncing your classroom access...
          </div>
        ) : (
          activeCoursesCount !== null && (
            <p className="text-xs text-slate-500">
              Active courses in your classroom: <strong>{activeCoursesCount}</strong>
            </p>
          )
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            href="/dashboard/my-courses"
            className="px-6 py-2.5 bg-[#4b8153] text-white font-semibold rounded-md hover:bg-[#3a6440] transition text-sm"
          >
            Go to My Courses
          </Link>
          <Link
            href="/dashboard/my-invoices"
            className="px-6 py-2.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition text-sm"
          >
            View Invoices
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-[#4b8153]" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
