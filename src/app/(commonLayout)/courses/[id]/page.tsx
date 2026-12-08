"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { motion, Variants } from "framer-motion";
import { courseService } from "@/services/courses.services";
import { useSession } from "@/lib/authClient";
import { ApiError, getApiErrorMessage } from "@/lib/axios/httpClient";
import { Course } from "@/types/course.types";
import CourseRecommendations from "@/components/shared/CourseRecommendations";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  ArrowLeft,
  Star,
  Users,
  Clock,
  BookOpen,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

export default function CourseDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();

  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const courseId = params?.id as string;
  const userRole = (session?.user as any)?.role?.toUpperCase();

  const fetchCourseDetails = useCallback(async () => {
    if (!courseId) return;
    setIsLoading(true);
    setIsNotFound(false);
    setLoadError(null);

    try {
      const courseData = await courseService.getCourseById(courseId);
      setCourse(courseData);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setIsNotFound(true);
      } else {
        setLoadError(
          getApiErrorMessage(error, "Failed to load course details."),
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourseDetails();
  }, [fetchCourseDetails]);

  const handleEnrollClick = () => {
    if (!session?.user) {
      router.push(
        `/login?callbackUrl=${encodeURIComponent(`/checkout/${courseId}`)}`,
      );
    } else if (userRole === "ADMIN") {
      router.push("/admin/dashboard/courses-management");
    } else if (userRole === "TEACHER") {
      router.push("/teacher/dashboard/classes");
    } else {
      router.push(`/checkout/${courseId}`);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-12 w-12 animate-spin text-[#6A8D52] mb-4" />
        <p className="text-slate-500 font-medium animate-pulse">
          Loading course architecture...
        </p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 dark:bg-slate-950 p-4 text-center">
        <AlertCircle className="h-14 w-14 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
          Unable to Load Course
        </h2>
        <p className="text-slate-500 mt-2 max-w-md">{loadError}</p>
        <div className="flex gap-3 mt-6">
          <Button onClick={fetchCourseDetails}>Try Again</Button>
          <Button variant="outline" onClick={() => router.push("/courses")}>
            Back to Catalog
          </Button>
        </div>
      </div>
    );
  }

  if (isNotFound || !course) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 dark:bg-slate-950 p-4 text-center">
        <BookOpen className="h-16 w-16 text-slate-300 mb-4" />
        <h2 className="text-2xl font-bold text-slate-700 dark:text-white">
          Course Not Found
        </h2>
        <p className="text-slate-500 mt-2 max-w-md">
          This course may have been archived or removed from the catalog.
        </p>
        <Button
          onClick={() => router.push("/courses")}
          variant="link"
          className="mt-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Catalog
        </Button>
      </div>
    );
  }

  const isFull =
    typeof course.maxCapacity === "number" &&
    typeof course._count?.enrollments === "number" &&
    course._count.enrollments >= course.maxCapacity;

  const fadeUp: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" },
    },
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20">
      <div className="relative bg-slate-900 text-white pt-32 pb-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-4xl bg-[#6A8D52]/10 blur-[120px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <button
            onClick={() => router.push("/courses")}
            className="flex items-center text-slate-400 hover:text-white transition-colors mb-8 text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to all courses
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="space-y-6"
            >
              <div className="inline-flex items-center rounded-full px-3 py-1 text-xs font-bold bg-[#E8AD31]/20 text-[#E8AD31] uppercase tracking-wider">
                <Star className="w-3 h-3 mr-1 fill-[#E8AD31]" /> Premium Catalog
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
                {course.title}
              </h1>

              <p className="text-lg text-slate-300 leading-relaxed max-w-xl line-clamp-3">
                {course.description ||
                  "Master the fundamentals and advanced techniques in this comprehensive curriculum designed by expert educators."}
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-sm text-slate-400">
                <div className="flex items-center">
                  <Users className="w-4 h-4 mr-2 text-[#6A8D52]" />{" "}
                  {course.maxCapacity
                    ? `${course._count?.enrollments ?? 0} / ${course.maxCapacity} Enrolled`
                    : "Open Capacity"}
                </div>
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-2 text-[#6A8D52]" /> Guided
                  Curriculum
                </div>
                <div className="flex items-center">
                  <ShieldCheck className="w-4 h-4 mr-2 text-[#6A8D52]" />{" "}
                  Verified Study Materials
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative aspect-video rounded-2xl overflow-hidden shadow-2xl border border-slate-700/50"
            >
              {course.thumbnail ? (
                <Image
                  src={course.thumbnail}
                  alt={course.title}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                  <BookOpen className="w-16 h-16 text-slate-600" />
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 relative">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2 space-y-12"
          >
            <section>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
                About This Course
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none text-slate-600 dark:text-slate-300">
                <p className="leading-relaxed whitespace-pre-wrap">
                  {course.description ||
                    "Detailed description not provided yet."}
                </p>
              </div>
            </section>

            <section className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
                What you will learn
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  "Structured, instructor-led lessons",
                  "Hands-on real-world exercises",
                  "Weekly progress & performance reports",
                  "Secure access to downloadable study materials",
                ].map((item, i) => (
                  <div key={i} className="flex items-start">
                    <CheckCircle2 className="w-5 h-5 text-[#6A8D52] mr-3 shrink-0 mt-0.5" />
                    <span className="text-slate-600 dark:text-slate-300">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-1"
          >
            <div className="sticky top-24 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                Enrollment Fee
              </h3>
              <div className="flex items-baseline gap-2 mb-6">
                <span className="text-5xl font-black text-slate-900 dark:text-white">
                  ৳{course.courseFee?.toLocaleString()}
                </span>
              </div>

              <Button
                onClick={handleEnrollClick}
                disabled={isFull && (!userRole || userRole === "STUDENT" || userRole === "USER")}
                className="w-full py-6 text-lg font-bold bg-[#6A8D52] hover:bg-[#587843] text-white shadow-lg shadow-[#6A8D52]/25 hover:scale-[1.02] transition-all disabled:hover:scale-100"
              >
                {userRole === "ADMIN"
                  ? "Manage in Admin Hub"
                  : userRole === "TEACHER"
                    ? "View My Classes"
                    : isFull
                      ? "Course Full"
                      : "Enroll Now"}
              </Button>

              <p className="text-center text-xs text-slate-500 mt-4 mb-6 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 mr-1" /> Secure SSLCommerz
                Checkout
              </p>

              <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                <h4 className="font-semibold text-slate-900 dark:text-white">
                  This course includes:
                </h4>
                <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                  <li className="flex items-center">
                    <BookOpen className="w-4 h-4 mr-3 text-slate-400" />{" "}
                    Downloadable study resources
                  </li>
                  <li className="flex items-center">
                    <Users className="w-4 h-4 mr-3 text-slate-400" /> Instructor
                    guidance &amp; weekly feedback
                  </li>
                </ul>
              </div>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeUp}
        >
          <CourseRecommendations currentCourseId={courseId} />
        </motion.div>
      </div>
    </div>
  );
}
