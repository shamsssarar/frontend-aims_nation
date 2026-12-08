"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/lib/authClient";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2,
  BookX,
  GraduationCap,
  Compass,
  Clock,
  BookOpen,
  FileText,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { enrollmentService } from "@/services/enrollment.services";
import { paymentService } from "@/services/payment.services";
import {
  profileService,
  StudentProfileResponse,
} from "@/services/profile.services";
import { studentServices } from "@/services/student.services";
import {
  weeklyReportService,
  WeeklyReport,
} from "@/services/weekyReports.services";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const { data: session, isPending: isAuthPending } = useSession();

  const [activeCoursesCount, setActiveCoursesCount] = useState(0);
  const [pendingPaymentsCount, setPendingPaymentsCount] = useState(0);
  const [myCourses, setMyCourses] = useState<any[]>([]);
  const [myReports, setMyReports] = useState<WeeklyReport[]>([]);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const [onboardingForm, setOnboardingForm] = useState({
    schoolGrade: "",
    contactNo: "",
    address: "",
    dateOfBirth: "",
  });
  const [isSavingOnboarding, setIsSavingOnboarding] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);

  const [isFetchingData, setIsFetchingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const router = useRouter();

  const fetchDashboardData = useCallback(async () => {
    setIsFetchingData(true);
    setLoadError(null);
    try {
      const [profileRes, enrollmentsRes, paymentsRes, reportsRes] =
        await Promise.all([
          profileService.getProfile().catch(() => null),
          enrollmentService.getMyEnrollments(),
          paymentService.getMyPayments(),
          weeklyReportService.getMyReports().catch(() => []),
        ]);

      const studentProfile = profileRes as StudentProfileResponse | null;
      if (studentProfile && studentProfile.schoolGrade == null) {
        setNeedsOnboarding(true);
        setOnboardingForm((prev) => ({
          ...prev,
          contactNo: studentProfile.contactNo || "",
          address: studentProfile.address || "",
        }));
      } else {
        setNeedsOnboarding(false);
      }

      const enrollments = Array.isArray(enrollmentsRes) ? enrollmentsRes : [];
      const payments = Array.isArray(paymentsRes) ? paymentsRes : [];
      const reports = Array.isArray(reportsRes) ? reportsRes : [];

      const activeEnrollmentsList = enrollments.filter(
        (e: any) => e.status === "ACTIVE",
      );
      const pendingPaymentsList = payments.filter(
        (i: any) => i.status === "PENDING",
      );

      setActiveCoursesCount(activeEnrollmentsList.length);
      setPendingPaymentsCount(pendingPaymentsList.length);
      setMyCourses(activeEnrollmentsList);
      setMyReports(reports);
    } catch (error) {
      setLoadError(getApiErrorMessage(error, "Failed to load dashboard data."));
    } finally {
      setIsFetchingData(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthPending) return;

    if (!session?.user) {
      router.replace("/login?callbackUrl=%2Fdashboard");
      return;
    }

    const role = (session.user as any).role?.toUpperCase();
    if (role === "TEACHER") {
      router.replace("/teacher/dashboard");
      return;
    } else if (role === "ADMIN") {
      router.replace("/admin/dashboard");
      return;
    }

    fetchDashboardData();
  }, [session, isAuthPending, router, fetchDashboardData]);

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingOnboarding) return;

    const grade = onboardingForm.schoolGrade.trim();
    const contact = onboardingForm.contactNo.trim();
    const address = onboardingForm.address.trim();

    if (!grade || grade.length > 50) {
      setOnboardingError("School grade is required (1–50 characters).");
      return;
    }
    if (contact.length > 15) {
      setOnboardingError("Contact number cannot exceed 15 characters.");
      return;
    }
    if (address.length > 300) {
      setOnboardingError("Address cannot exceed 300 characters.");
      return;
    }

    setIsSavingOnboarding(true);
    setOnboardingError(null);
    try {
      await studentServices.createStudentProfile({
        schoolGrade: grade,
        contactNo: contact || undefined,
        address: address || undefined,
        dateOfBirth: onboardingForm.dateOfBirth
          ? new Date(onboardingForm.dateOfBirth).toISOString()
          : undefined,
      });
      setNeedsOnboarding(false);
    } catch (err) {
      setOnboardingError(
        getApiErrorMessage(err, "Could not save onboarding details."),
      );
    } finally {
      setIsSavingOnboarding(false);
    }
  };

  if (isAuthPending || isFetchingData) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto p-4 md:p-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center">
          <GraduationCap className="mr-3 h-8 w-8 text-primary" />
          Welcome back, {session?.user?.name?.split(" ")[0] || "Student"}!
        </h2>
        <p className="text-muted-foreground mt-2">
          Here is your live academic overview at AiMS Nation.
        </p>
      </div>

      {loadError && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchDashboardData}>
            Retry
          </Button>
        </div>
      )}

      {/* STUDENT ONBOARDING GATE (M4 — triggered when schoolGrade is null, e.g. Google OAuth) */}
      {needsOnboarding && (
        <Card className="border-primary/40 bg-primary/5 shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              Complete Your Student Profile
            </CardTitle>
            <CardDescription>
              Please add your school grade so instructors and admins can assign
              your classes accurately.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {onboardingError && (
              <div className="mb-4 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{onboardingError}</span>
              </div>
            )}
            <form
              onSubmit={handleOnboardingSubmit}
              className="grid gap-4 md:grid-cols-2"
            >
              <div className="space-y-2">
                <Label htmlFor="onb-grade">
                  School Grade <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="onb-grade"
                  required
                  maxLength={50}
                  placeholder="e.g. Class 9 / O-Level"
                  value={onboardingForm.schoolGrade}
                  onChange={(e) =>
                    setOnboardingForm({
                      ...onboardingForm,
                      schoolGrade: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="onb-contact">Contact Number</Label>
                <Input
                  id="onb-contact"
                  type="tel"
                  maxLength={15}
                  placeholder="e.g. 01711..."
                  value={onboardingForm.contactNo}
                  onChange={(e) =>
                    setOnboardingForm({
                      ...onboardingForm,
                      contactNo: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="onb-dob">Date of Birth</Label>
                <Input
                  id="onb-dob"
                  type="date"
                  value={onboardingForm.dateOfBirth}
                  onChange={(e) =>
                    setOnboardingForm({
                      ...onboardingForm,
                      dateOfBirth: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="onb-address">Address (Optional)</Label>
                <Input
                  id="onb-address"
                  maxLength={300}
                  placeholder="e.g. Banani, Dhaka"
                  value={onboardingForm.address}
                  onChange={(e) =>
                    setOnboardingForm({
                      ...onboardingForm,
                      address: e.target.value,
                    })
                  }
                />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <Button type="submit" disabled={isSavingOnboarding}>
                  {isSavingOnboarding ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Complete Onboarding"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* KPI CARDS */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-t-4 border-t-primary shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Enrollments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">
              {activeCoursesCount}
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-amber-500 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">
              {pendingPaymentsCount}
            </div>
            {pendingPaymentsCount > 0 && (
              <p className="text-xs text-amber-600 font-medium mt-1">
                Check My Invoices for status
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-secondary shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Weekly Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">
              {myReports.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Instructor progress updates
            </p>
          </CardContent>
        </Card>
      </div>

      {/* DYNAMIC CLASSROOM SECTION */}
      <div className="space-y-4 pt-4">
        <h2 className="text-2xl font-semibold tracking-tight">My Classroom</h2>

        {activeCoursesCount === 0 && pendingPaymentsCount === 0 && (
          <Card className="border-dashed border-2 bg-slate-50/50">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="bg-primary/10 p-4 rounded-full mb-4">
                <BookX className="h-10 w-10 text-primary" />
              </div>
              <CardTitle className="text-xl mb-2">
                Your classroom is currently empty
              </CardTitle>
              <CardDescription className="max-w-md mx-auto mb-6">
                You haven&apos;t enrolled in any courses yet.
              </CardDescription>
              <Button
                onClick={() => router.push("/courses")}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Compass className="mr-2 h-4 w-4" /> Explore Available Courses
              </Button>
            </CardContent>
          </Card>
        )}

        {pendingPaymentsCount > 0 && (
          <Card className="border-amber-200 bg-amber-50/50 shadow-sm mb-6">
            <CardContent className="flex flex-col items-center justify-center py-8 text-center">
              <div className="bg-amber-100 p-4 rounded-full mb-4">
                <Clock className="h-10 w-10 text-amber-600" />
              </div>
              <CardTitle className="text-xl mb-2 text-amber-900">
                Pending Payment Activity
              </CardTitle>
              <CardDescription className="max-w-md mx-auto text-amber-700">
                You have {pendingPaymentsCount} pending invoice(s). Visit My
                Courses or My Invoices to resume checkout or track verification.
              </CardDescription>
            </CardContent>
          </Card>
        )}

        {activeCoursesCount > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myCourses.map((enrollment) => (
              <Card
                key={enrollment.id}
                className="border-primary/20 shadow-sm hover:shadow-md transition-all duration-200"
              >
                <CardContent className="p-6">
                  <div className="bg-primary/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4 border border-primary/20">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-bold text-lg mb-2 line-clamp-1 text-slate-900 dark:text-white">
                    {enrollment.course?.title || "Course Details"}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4 flex items-center">
                    Enrolled:{" "}
                    {enrollment.enrollmentDate
                      ? new Date(enrollment.enrollmentDate).toLocaleDateString()
                      : "Active"}
                  </p>
                  <Button
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    onClick={() =>
                      router.push(
                        `/dashboard/my-courses?courseId=${enrollment.courseId}`,
                      )
                    }
                  >
                    Open Study Materials
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* WEEKLY PROGRESS REPORTS */}
      {myReports.length > 0 && (
        <div className="space-y-4 pt-4">
          <h2 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Recent Weekly Reports
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {myReports.slice(0, 6).map((report) => (
              <Card key={report.id} className="shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      {report.course?.title || "Course Report"}
                    </CardTitle>
                    <span className="text-xs text-muted-foreground">
                      Week of{" "}
                      {new Date(report.weekStartDate).toLocaleDateString()}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="px-2 py-0.5 rounded bg-green-50 text-green-700 border border-green-200 font-medium">
                      Present: {report.daysPresent}d
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                      Absent: {report.daysAbsent}d
                    </span>
                    {report.examScore !== null &&
                      report.examScore !== undefined && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                          Score: {report.examScore}
                        </span>
                      )}
                    {report.behaviorStatus && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                        {report.behaviorStatus.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                  {report.teacherComments && (
                    <p className="text-muted-foreground text-xs pt-1">
                      &ldquo;{report.teacherComments}&rdquo;
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
