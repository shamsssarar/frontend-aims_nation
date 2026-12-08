"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@/lib/authClient";
import { enrollmentService } from "@/services/enrollment.services";
import { paymentService } from "@/services/payment.services";
import { Enrollment } from "@/types/enrollment.types";
import { Payment } from "@/types/payment.types";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, Clock, ArrowRight, Lock, CreditCard } from "lucide-react";
import { motion } from "framer-motion";
import { CourseMaterialsSheet } from "@/components/ui/courseMaterialsSheet";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";

function MyCoursesContent() {
  const { data: session, isPending: isAuthPending } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get("courseId");

  const [activeEnrollments, setActiveEnrollments] = useState<Enrollment[]>([]);
  const [pendingPayments, setPendingPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedCourseTitle, setSelectedCourseTitle] = useState("");

  useEffect(() => {
    if (isAuthPending) return;

    if (!session?.user?.id) {
      router.replace("/login?callbackUrl=%2Fdashboard%2Fmy-courses");
      return;
    }

    let isMounted = true;

    const fetchMyCoursesData = async () => {
      try {
        setIsLoading(true);
        const [enrollmentsRes, paymentsRes] = await Promise.all([
          enrollmentService.getMyEnrollments(),
          paymentService.getMyPayments(),
        ]);

        if (!isMounted) return;

        const enrollments = Array.isArray(enrollmentsRes) ? enrollmentsRes : [];
        const payments = Array.isArray(paymentsRes) ? paymentsRes : [];

        const active = enrollments.filter((e) => e.status === "ACTIVE");
        const activeCourseIds = new Set(active.map((e) => e.courseId));
        const pending = payments.filter(
          (p) => p.status === "PENDING" && !activeCourseIds.has(p.courseId),
        );

        setActiveEnrollments(active);
        setPendingPayments(pending);

        if (initialCourseId) {
          const matched = active.find((e) => e.courseId === initialCourseId);
          if (matched) {
            setSelectedCourseId(matched.courseId);
            setSelectedCourseTitle(matched.course?.title || "Course");
            setIsSheetOpen(true);
          }
        }
      } catch (error) {
        console.error("Failed to fetch courses data:", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchMyCoursesData();

    return () => {
      isMounted = false;
    };
  }, [session?.user?.id, isAuthPending, router, initialCourseId]);

  if (isAuthPending || isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <AiMSNationInlineLoader />
      </div>
    );
  }

  if (activeEnrollments.length === 0 && pendingPayments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4 animate-in fade-in duration-500">
        <div className="h-24 w-24 bg-primary/10 rounded-full flex items-center justify-center mb-2">
          <BookOpen className="h-12 w-12 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">
          No Active Courses
        </h2>
        <p className="text-muted-foreground max-w-md">
          You aren&apos;t enrolled in any classes yet. Browse our catalog to
          start your learning journey at AiMS Nation.
        </p>
        <Button
          className="mt-4 bg-primary hover:bg-primary/90"
          onClick={() => router.push("/courses")}
        >
          Browse Catalog
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">
          My Learning
        </h2>
        <p className="text-muted-foreground mt-2">
          Access your enrolled classes and study materials here.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {activeEnrollments.map((enrollment, index) => (
          <motion.div
            key={`active-${enrollment.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.08 }}
          >
            <Card className="flex flex-col h-full border-t-4 border-t-primary hover:shadow-md transition-all duration-200">
              <CardHeader>
                <CardTitle className="line-clamp-2 text-xl">
                  {enrollment.course?.title || "Course Name"}
                </CardTitle>
                <CardDescription className="line-clamp-2 mt-2">
                  {enrollment.course?.description ||
                    "Dive into the curriculum and explore the study resources provided by your instructor."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <div className="flex items-center text-sm text-muted-foreground bg-primary/10 p-2 rounded-md w-fit border border-primary/20">
                  <BookOpen className="mr-2 h-4 w-4 text-primary" />
                  Status:{" "}
                  <span className="font-semibold ml-1 text-primary">
                    ACTIVE
                  </span>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground group"
                  onClick={() => {
                    setSelectedCourseId(enrollment.courseId);
                    setSelectedCourseTitle(
                      enrollment.course?.title || "Course",
                    );
                    setIsSheetOpen(true);
                  }}
                >
                  View Materials
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        ))}

        {pendingPayments.map((payment, index) => {
          const isSSLCommerz =
            payment.paymentMethod?.toUpperCase() === "SSLCOMMERZ";

          return (
            <motion.div
              key={`pending-${payment.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                delay: (activeEnrollments.length + index) * 0.08,
              }}
            >
              <Card className="flex flex-col h-full border-t-4 border-t-amber-400 bg-slate-50/70">
                <CardHeader>
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="line-clamp-2 text-xl text-slate-700">
                      {payment.course?.title || "Course Request"}
                    </CardTitle>
                    <Lock className="h-5 w-5 text-amber-500 shrink-0" />
                  </div>
                  <CardDescription className="line-clamp-3 mt-2 text-amber-700/90">
                    {isSSLCommerz
                      ? "Your online checkout was not completed. Click below to start a fresh payment session."
                      : "Your manual payment is awaiting administrator verification. Materials will unlock automatically upon approval."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="flex items-center text-sm text-amber-700 bg-amber-100/50 p-2 rounded-md w-fit border border-amber-200">
                    <Clock className="mr-2 h-4 w-4 text-amber-600" />
                    Status:{" "}
                    <span className="font-semibold ml-1">
                      {isSSLCommerz ? "INCOMPLETE CHECKOUT" : "VERIFYING"}
                    </span>
                  </div>
                </CardContent>
                <CardFooter>
                  {isSSLCommerz ? (
                    <Button
                      className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                      onClick={() =>
                        router.push(`/checkout/${payment.courseId}`)
                      }
                    >
                      <CreditCard className="mr-2 h-4 w-4" /> Resume Checkout
                    </Button>
                  ) : (
                    <Button
                      disabled
                      className="w-full bg-slate-200 text-slate-500 border-none cursor-not-allowed"
                    >
                      <Lock className="mr-2 h-4 w-4" /> Awaiting Approval
                    </Button>
                  )}
                </CardFooter>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <CourseMaterialsSheet
        isOpen={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        courseId={selectedCourseId}
        courseTitle={selectedCourseTitle}
      />
    </div>
  );
}

export default function MyCoursesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[50vh] items-center justify-center">
          <AiMSNationInlineLoader />
        </div>
      }
    >
      <MyCoursesContent />
    </Suspense>
  );
}
