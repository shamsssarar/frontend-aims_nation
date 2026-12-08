"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/authClient";
import { courseService } from "@/services/courses.services";
import {
  Card,
  CardContent,
  CardFooter,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Loader2,
  Search,
  BookOpen,
  Users,
  UserCircle,
  Star,
  Clock,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import Image from "next/image";
import { enrollmentService } from "@/services/enrollment.services";
import { Course, ICourseQuery } from "@/types/course.types";
import { getApiErrorMessage, PaginationMeta } from "@/lib/axios/httpClient";
import Link from "next/link";

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Robotics: ["Robotic", "Robotics", "Arduino"],
  Arts: ["Art", "Craft", "Drawing", "Painting"],
  Academics: ["Math", "Science", "English", "Physics"],
  Culinary: ["Cooking", "Baking", "Food"],
};

const CATEGORIES = ["All", "Robotics", "Arts", "Academics", "Culinary"];

export default function PublicCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOption, setSortOption] = useState<"" | "fee_asc" | "fee_desc">("");
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);

  const router = useRouter();
  const { data: session } = useSession();

  // Reset to page 1 when filters or sort change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedCategory, sortOption]);

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const userRole = (session?.user as any)?.role?.toUpperCase();

        const query: ICourseQuery = {
          page,
          limit: 9,
        };
        if (searchQuery.trim()) query.searchTerm = searchQuery.trim();
        if (sortOption === "fee_asc") {
          query.sortBy = "courseFee";
          query.sortOrder = "asc";
        } else if (sortOption === "fee_desc") {
          query.sortBy = "courseFee";
          query.sortOrder = "desc";
        }

        const isStudent = userRole === "STUDENT" || userRole === "USER";
        const [coursesRes, myEnrollments] = await Promise.all([
          courseService.getAllCourses(query),
          isStudent ? enrollmentService.getMyEnrollments() : Promise.resolve([]),
        ]);

        if (!isMounted) return;

        let coursesArray = Array.isArray(coursesRes.data) ? coursesRes.data : [];

        if (selectedCategory !== "All") {
          const keywords = CATEGORY_KEYWORDS[selectedCategory] || [
            selectedCategory,
          ];
          coursesArray = coursesArray.filter((course) => {
            const title = course.title.toLowerCase();
            const desc = (course.description || "").toLowerCase();
            return keywords.some(
              (keyword) =>
                title.includes(keyword.toLowerCase()) ||
                desc.includes(keyword.toLowerCase()),
            );
          });
        }

        setCourses(coursesArray);
        setMeta(coursesRes.meta);

        if (Array.isArray(myEnrollments) && myEnrollments.length > 0) {
          setEnrolledCourseIds(
            myEnrollments
              .filter((env) => env.status === "ACTIVE")
              .map((env) => env.courseId),
          );
        } else {
          setEnrolledCourseIds([]);
        }
      } catch (err) {
        if (isMounted) {
          setError(getApiErrorMessage(err, "Failed to load courses."));
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    const timeoutId = setTimeout(fetchData, 250);
    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [searchQuery, selectedCategory, sortOption, page, session?.user]);

  const handleCourseAction = (
    courseId: string,
    role?: string,
    isEnrolled?: boolean,
  ) => {
    if (!session?.user) {
      return router.push(
        `/login?callbackUrl=${encodeURIComponent(`/checkout/${courseId}`)}`,
      );
    }
    if (isEnrolled) {
      return router.push(`/dashboard/my-courses?courseId=${courseId}`);
    }
    // Teachers should inspect public details rather than hitting 403 on unowned class control centers
    if (role === "TEACHER" || role === "ADMIN") {
      return router.push(`/courses/${courseId}`);
    }
    router.push(`/checkout/${courseId}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-4 sm:px-6 lg:px-8 mt-20">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="text-center space-y-4 max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="inline-flex items-center rounded-full px-4 py-1.5 text-sm font-bold text-[#6A8D52] bg-[#6A8D52]/10 mb-4 uppercase tracking-wider">
            AiMS Nation Catalog
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Level Up Your Skills with <br className="hidden sm:block" />
            <span className="text-[#6A8D52]">Expert Instructors</span>
          </h1>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-6">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                  selectedCategory === category
                    ? "bg-[#6A8D52] text-white shadow-md shadow-[#6A8D52]/20 scale-105"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#6A8D52] dark:hover:border-[#6A8D52] hover:text-[#6A8D52] dark:hover:text-[#6A8D52]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 max-w-2xl mx-auto mt-8">
            <div className="relative flex-grow">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <Input
                type="text"
                placeholder="Search for a course (e.g., Robotics)..."
                className="pl-12 py-6 text-lg rounded-full shadow-sm border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus-visible:ring-[#6A8D52]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="relative min-w-[180px]">
              <select
                className="w-full h-full appearance-none pl-10 pr-4 py-3 sm:py-0 text-sm font-medium rounded-full shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#6A8D52]"
                value={sortOption}
                onChange={(e) =>
                  setSortOption(e.target.value as "" | "fee_asc" | "fee_desc")
                }
              >
                <option value="">Sort by: Newest</option>
                <option value="fee_asc">Price: Low to High</option>
                <option value="fee_desc">Price: High to Low</option>
              </select>
              <ArrowDownUp className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>
          </div>
        </div>

        {error && (
          <div className="max-w-xl mx-auto p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col justify-center items-center py-32 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-[#6A8D52]" />
            <p className="text-slate-500 dark:text-slate-400 animate-pulse">
              Loading curriculum...
            </p>
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-32 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
            <BookOpen className="h-16 w-16 mx-auto mb-4 text-slate-300 dark:text-slate-700" />
            <p className="text-xl font-medium text-slate-600 dark:text-slate-400">
              No courses found matching your criteria.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-12">
              {courses.map((course) => {
                const userRole = (session?.user as any)?.role?.toUpperCase();
                const isEnrolled = enrolledCourseIds.includes(course.id);
                const isFull =
                  typeof course.maxCapacity === "number" &&
                  typeof course._count?.enrollments === "number" &&
                  course._count.enrollments >= course.maxCapacity;

                return (
                  <Card
                    key={course.id}
                    className="flex flex-col group hover:shadow-xl transition-all duration-300 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:-translate-y-1"
                  >
                    <div className="relative h-48 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      {course.thumbnail ? (
                        <Image
                          src={course.thumbnail}
                          alt={course.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-tr from-[#6A8D52]/20 to-[#E8AD31]/20 flex items-center justify-center">
                          <BookOpen className="h-12 w-12 text-[#6A8D52]/40" />
                        </div>
                      )}
                      <div className="absolute top-4 right-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center shadow-sm">
                        {isFull ? (
                          <span className="text-red-600">Full</span>
                        ) : (
                          <>
                            <Star className="w-3 h-3 text-[#E8AD31] mr-1 fill-[#E8AD31]" />
                            Open
                          </>
                        )}
                      </div>
                    </div>

                    <CardContent className="flex-grow p-6 space-y-4">
                      <CardTitle className="text-xl line-clamp-2 leading-tight group-hover:text-[#6A8D52] transition-colors cursor-pointer">
                        <Link href={`/courses/${course.id}`}>{course.title}</Link>
                      </CardTitle>
                      <div className="flex flex-col gap-2 pt-2">
                        <div className="flex items-center text-sm text-slate-600 dark:text-slate-400">
                          <UserCircle className="h-4 w-4 mr-2 text-[#6A8D52]" />
                          <span className="truncate">
                            {course.teacher?.user?.name || "Expert Instructor"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
                          <div className="flex items-center">
                            <Users className="h-4 w-4 mr-2 text-[#6A8D52]" />
                            <span>
                              {course.maxCapacity
                                ? `${course._count?.enrollments ?? 0}/${course.maxCapacity} Seats`
                                : "Open Seats"}
                            </span>
                          </div>
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-1 text-[#6A8D52]" />
                            <span>Structured</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>

                    <CardFooter className="bg-slate-50 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 p-6 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-1">
                          Course Fee
                        </p>
                        <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                          ৳ {course.courseFee?.toLocaleString()}
                        </p>
                      </div>

                      {(() => {
                        if (!session?.user) {
                          return (
                            <Button
                              onClick={() => handleCourseAction(course.id)}
                              variant="outline"
                              disabled={isFull}
                              className="bg-white hover:bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                            >
                              {isFull ? "Course Full" : "Log in to Enroll"}
                            </Button>
                          );
                        }
                        if (userRole === "ADMIN" || userRole === "TEACHER") {
                          return (
                            <Button
                              onClick={() =>
                                handleCourseAction(course.id, userRole)
                              }
                              variant="secondary"
                              className="bg-[#E8AD31]/10 text-[#E8AD31] hover:bg-[#E8AD31]/20 font-semibold"
                            >
                              View Course
                            </Button>
                          );
                        }
                        if (isEnrolled) {
                          return (
                            <Button
                              onClick={() =>
                                handleCourseAction(course.id, userRole, true)
                              }
                              className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 text-white font-semibold transition-all shadow-md"
                            >
                              Continue Learning →
                            </Button>
                          );
                        }
                        return (
                          <Button
                            disabled={isFull}
                            onClick={() =>
                              handleCourseAction(course.id, userRole, false)
                            }
                            className="bg-[#6A8D52] hover:bg-[#587843] text-white shadow-lg shadow-[#6A8D52]/20 font-semibold transition-all hover:scale-105 disabled:hover:scale-100"
                          >
                            {isFull ? "Course Full" : "Enroll Now"}
                          </Button>
                        );
                      })()}
                    </CardFooter>
                  </Card>
                );
              })}
            </div>

            {meta.totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-8">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  Page <strong>{meta.page}</strong> of{" "}
                  <strong>{meta.totalPages}</strong>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                >
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
