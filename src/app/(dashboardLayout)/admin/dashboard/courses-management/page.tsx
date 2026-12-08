"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Loader2,
  BookOpen,
  Edit,
  Trash2,
  Users,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  UserCheck,
} from "lucide-react";
import { courseService } from "@/services/courses.services";
import {
  teacherService,
  ActiveTeacher,
  getTeacherDisplayName,
  getTeacherDisplayEmail,
} from "@/services/teacher.services";
import { ApiError, getApiErrorMessage, PaginationMeta } from "@/lib/axios/httpClient";
import { Course } from "@/types/course.types";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";

const UNASSIGNED_VALUE = "__UNASSIGNED__";

export default function CoursesManagementPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [teachers, setTeachers] = useState<ActiveTeacher[]>([]);
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState({
    title: "",
    description: "",
    courseFee: "",
    maxCapacity: "20",
    teacherId: UNASSIGNED_VALUE,
  });

  // Dedicated Late-Assignment Modal (PATCH /api/v1/courses/:id/assign-teacher)
  const [assigningCourse, setAssigningCourse] = useState<Course | null>(null);
  const [assignTeacherId, setAssignTeacherId] = useState(UNASSIGNED_VALUE);
  const [isAssigningTeacher, setIsAssigningTeacher] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Edit Modal (M9: courseFee optional, teacherId reassign/null unassign)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    courseFee: "",
    maxCapacity: "",
    teacherId: UNASSIGNED_VALUE,
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Roster Modal (M9: Admin roster access)
  const [rosterCourse, setRosterCourse] = useState<Course | null>(null);
  const [rosterItems, setRosterItems] = useState<any[]>([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [rosterError, setRosterError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const refreshActiveTeachers = useCallback(async () => {
    setIsLoadingTeachers(true);
    try {
      const teachersRes = await teacherService.getAllTeachers();
      setTeachers(Array.isArray(teachersRes) ? teachersRes : []);
    } catch (error) {
      console.error("Failed to refresh active teachers:", error);
    } finally {
      setIsLoadingTeachers(false);
    }
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [coursesRes, teachersRes] = await Promise.all([
        courseService.getAllCourses({
          page,
          limit: 10,
          unassigned: unassignedOnly ? true : undefined,
        }),
        teacherService.getAllTeachers(),
      ]);

      setCourses(Array.isArray(coursesRes.data) ? coursesRes.data : []);
      setMeta(coursesRes.meta);
      setTeachers(Array.isArray(teachersRes) ? teachersRes : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to fetch courses."),
      });
    } finally {
      setIsLoading(false);
    }
  }, [page, unassignedOnly]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateCourse = async () => {
    if (isSubmitting) return;

    const title = courseForm.title.trim();
    const description = courseForm.description.trim();
    const fee = Number(courseForm.courseFee);
    const capacity = courseForm.maxCapacity
      ? Number(courseForm.maxCapacity)
      : undefined;

    if (title.length < 3 || title.length > 200) {
      setModalError("Course title must be between 3 and 200 characters.");
      return;
    }
    if (description.length > 5000) {
      setModalError("Description cannot exceed 5000 characters.");
      return;
    }
    if (
      courseForm.courseFee.trim() === "" ||
      !Number.isInteger(fee) ||
      fee < 0
    ) {
      setModalError("Course fee must be a non-negative whole number.");
      return;
    }
    if (
      capacity !== undefined &&
      (!Number.isInteger(capacity) || capacity < 1 || capacity > 500)
    ) {
      setModalError("Max capacity must be a whole number between 1 and 500.");
      return;
    }

    setIsSubmitting(true);
    setModalError(null);
    try {
      await courseService.createCourse({
        title,
        description: description || undefined,
        courseFee: fee,
        maxCapacity: capacity,
        teacherId:
          courseForm.teacherId !== UNASSIGNED_VALUE
            ? courseForm.teacherId
            : undefined,
      });

      setIsCreateOpen(false);
      setCourseForm({
        title: "",
        description: "",
        courseFee: "",
        maxCapacity: "20",
        teacherId: UNASSIGNED_VALUE,
      });
      setFeedback({ type: "success", text: "Course created successfully." });
      fetchData();
    } catch (error) {
      setModalError(getApiErrorMessage(error, "Failed to create course."));
      if (error instanceof ApiError && error.status === 404) {
        fetchData();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setEditError(null);
    refreshActiveTeachers();
    setEditForm({
      title: course.title || "",
      description: course.description || "",
      courseFee:
        course.courseFee !== undefined && course.courseFee !== null
          ? String(course.courseFee)
          : "",
      maxCapacity:
        course.maxCapacity !== undefined && course.maxCapacity !== null
          ? String(course.maxCapacity)
          : "",
      teacherId: course.teacher?.id || course.teacherId || UNASSIGNED_VALUE,
    });
  };

  const handleSaveEdit = async () => {
    if (!editingCourse || isUpdating) return;

    const title = editForm.title.trim();
    const description = editForm.description.trim();

    if (title.length < 3 || title.length > 200) {
      setEditError("Course title must be between 3 and 200 characters.");
      return;
    }
    if (description.length > 5000) {
      setEditError("Description cannot exceed 5000 characters.");
      return;
    }

    const payload: {
      title?: string;
      description?: string;
      courseFee?: number;
      maxCapacity?: number;
      teacherId?: string | null;
    } = {
      title,
      description,
      teacherId:
        editForm.teacherId === UNASSIGNED_VALUE ? null : editForm.teacherId,
    };

    if (editForm.courseFee.trim() !== "") {
      const fee = Number(editForm.courseFee);
      if (!Number.isInteger(fee) || fee < 0) {
        setEditError("Course fee must be a non-negative whole number.");
        return;
      }
      payload.courseFee = fee;
    }

    if (editForm.maxCapacity.trim() !== "") {
      const cap = Number(editForm.maxCapacity);
      if (!Number.isInteger(cap) || cap < 1 || cap > 500) {
        setEditError("Max capacity must be a whole number between 1 and 500.");
        return;
      }
      payload.maxCapacity = cap;
    }

    setIsUpdating(true);
    setEditError(null);
    try {
      await courseService.updateCourse(editingCourse.id, payload);
      setEditingCourse(null);
      setFeedback({ type: "success", text: "Course updated successfully." });
      fetchData();
    } catch (error) {
      setEditError(getApiErrorMessage(error, "Failed to update course."));
      if (error instanceof ApiError && error.status === 404) {
        fetchData();
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const openAssignModal = (course: Course) => {
    setAssigningCourse(course);
    setAssignError(null);
    setAssignTeacherId(course.teacher?.id || course.teacherId || UNASSIGNED_VALUE);
    refreshActiveTeachers();
  };

  const handleAssignTeacherSave = async () => {
    if (!assigningCourse || isAssigningTeacher) return;
    setIsAssigningTeacher(true);
    setAssignError(null);
    try {
      const targetTeacherId =
        assignTeacherId === UNASSIGNED_VALUE ? null : assignTeacherId;
      await courseService.assignTeacher(assigningCourse.id, targetTeacherId);
      setAssigningCourse(null);
      setFeedback({
        type: "success",
        text: targetTeacherId
          ? `Assigned teacher to "${assigningCourse.title}".`
          : `Unassigned teacher from "${assigningCourse.title}".`,
      });
      await fetchData();
    } catch (error) {
      setAssignError(
        getApiErrorMessage(error, "Failed to update course teacher."),
      );
      if (error instanceof ApiError && error.status === 404) {
        refreshActiveTeachers();
      }
    } finally {
      setIsAssigningTeacher(false);
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    if (deletingId) return;
    if (
      !window.confirm(
        `Archive "${course.title}"? Soft-deleted courses are hidden from listings and new checkouts.`,
      )
    ) {
      return;
    }

    setDeletingId(course.id);
    setFeedback(null);
    try {
      await courseService.deleteCourse(course.id);
      setFeedback({
        type: "success",
        text: `Course "${course.title}" archived.`,
      });
      fetchData();
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to archive course."),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenRoster = async (course: Course) => {
    setRosterCourse(course);
    setRosterItems([]);
    setRosterError(null);
    setIsLoadingRoster(true);
    try {
      const res = await courseService.getCourseRoster(course.id);
      setRosterItems(Array.isArray(res) ? res : []);
    } catch (error) {
      setRosterError(
        getApiErrorMessage(error, "Failed to load course roster."),
      );
    } finally {
      setIsLoadingRoster(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Course Management
          </h1>
          <p className="text-muted-foreground mt-2">
            Create, edit, archive courses, inspect rosters, and assign hired
            teachers.
          </p>
        </div>

        <Dialog
          open={isCreateOpen}
          onOpenChange={(open) => {
            setIsCreateOpen(open);
            if (open) {
              refreshActiveTeachers();
            } else {
              setModalError(null);
            }
          }}
        >
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
              <Plus className="mr-2 h-4 w-4" /> Create Course
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Create New Course</DialogTitle>
              <DialogDescription>
                Assign a hired teacher now or leave unassigned as a draft
                course.
              </DialogDescription>
            </DialogHeader>

            {modalError && (
              <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <div className="grid gap-4 py-2">
              <div className="space-y-2">
                <Label>
                  Course Title <span className="text-red-500">*</span>
                </Label>
                <Input
                  placeholder="e.g., Advanced Robotics"
                  maxLength={200}
                  value={courseForm.title}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, title: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Description (Optional)</Label>
                <Textarea
                  placeholder="Course syllabus, objectives, and prerequisites..."
                  maxLength={5000}
                  value={courseForm.description}
                  onChange={(e) =>
                    setCourseForm({
                      ...courseForm,
                      description: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Assign Active Teacher (Optional)</Label>
                <Select
                  value={courseForm.teacherId}
                  onValueChange={(val) =>
                    setCourseForm({ ...courseForm, teacherId: val })
                  }
                  disabled={isLoadingTeachers}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        isLoadingTeachers
                          ? "Loading active teachers..."
                          : "Leave unassigned (Draft)"
                      }
                    />
                  </SelectTrigger>

                  <SelectContent className="z-[9999]">
                    <SelectItem value={UNASSIGNED_VALUE}>
                      Unassigned (Draft Course)
                    </SelectItem>
                    {teachers.map((teacher) => {
                      const name = getTeacherDisplayName(teacher);
                      const email = getTeacherDisplayEmail(teacher);
                      return (
                        <SelectItem key={teacher.id} value={teacher.id}>
                          {name}
                          {email ? ` (${email})` : ""}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Only active teachers are listed. Omit to create an unassigned
                  course.
                </p>
              </div>

              <div className="space-y-2">
              <Label>Assigned Teacher</Label>
              <Select
                value={editForm.teacherId}
                onValueChange={(val) =>
                  setEditForm({ ...editForm, teacherId: val })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>
                <SelectContent className="z-[9999]">
                  <SelectItem value={UNASSIGNED_VALUE}>Unassigned</SelectItem>
                  {teachers.map((teacher) => {
                    const name = getTeacherDisplayName(teacher);
                    const email = getTeacherDisplayEmail(teacher);
                    return (
                      <SelectItem key={teacher.id} value={teacher.id}>
                        {name}
                        {email ? ` (${email})` : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>
                    Course Fee (৳) <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    placeholder="5000"
                    value={courseForm.courseFee}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        courseFee: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Capacity (1–500)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={500}
                    step={1}
                    placeholder="30"
                    value={courseForm.maxCapacity}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        maxCapacity: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateCourse}
                disabled={isSubmitting}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                    Creating...
                  </>
                ) : (
                  "Save Course"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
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

      <div className="flex items-center gap-2">
        <div className="inline-flex bg-slate-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setUnassignedOnly(false);
              setPage(1);
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              !unassignedOnly
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            All Active Courses
          </button>
          <button
            type="button"
            onClick={() => {
              setUnassignedOnly(true);
              setPage(1);
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              unassignedOnly
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Unassigned Only
          </button>
        </div>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Course Title</TableHead>
              <TableHead>Assigned Teacher</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Fee</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  <AiMSNationInlineLoader />
                </TableCell>
              </TableRow>
            ) : courses.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  No active courses found. Click &apos;Create Course&apos; to
                  add one.
                </TableCell>
              </TableRow>
            ) : (
              courses.map((course) => (
                <TableRow key={course.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center">
                      <BookOpen className="h-4 w-4 mr-2 text-primary shrink-0" />
                      <span>{course.title}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {course.teacher?.user?.name ? (
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {course.teacher.user.name}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 text-xs font-medium">
                        Unassigned
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {course._count?.enrollments !== undefined
                      ? `${course._count.enrollments} / ${course.maxCapacity ?? "∞"}`
                      : (course.maxCapacity ?? "—")}
                  </TableCell>
                  <TableCell className="font-semibold text-primary">
                    ৳ {course.courseFee?.toLocaleString() || "0"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant={course.teacher ? "ghost" : "outline"}
                        size="sm"
                        className={
                          course.teacher
                            ? "text-slate-700 hover:text-primary"
                            : "text-primary border-primary/30 hover:bg-primary/10"
                        }
                        onClick={() => openAssignModal(course)}
                        title={
                          course.teacher
                            ? "Reassign or Unassign Teacher"
                            : "Assign Active Teacher"
                        }
                      >
                        <UserCheck className="h-4 w-4 mr-1" />
                        {course.teacher ? "Reassign" : "Assign Teacher"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenRoster(course)}
                        title="View Enrolled Students"
                      >
                        <Users className="h-4 w-4 mr-1" /> Roster
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(course)}
                        title="Edit Course"
                      >
                        <Edit className="h-4 w-4 mr-1" /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={deletingId === course.id}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleDeleteCourse(course)}
                        title="Archive Course"
                      >
                        {deletingId === course.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-end gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Prev
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {meta.page} of {meta.totalPages}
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

      {/* EDIT COURSE MODAL */}
      <Dialog
        open={Boolean(editingCourse)}
        onOpenChange={(open) => !open && setEditingCourse(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Course</DialogTitle>
            <DialogDescription>
              Update course details. Fee and capacity are optional on edit.
            </DialogDescription>
          </DialogHeader>

          {editError && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Course Title</Label>
              <Input
                maxLength={200}
                value={editForm.title}
                onChange={(e) =>
                  setEditForm({ ...editForm, title: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                maxLength={5000}
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Assigned Teacher</Label>
              <Select
                value={editForm.teacherId}
                onValueChange={(val) =>
                  setEditForm({ ...editForm, teacherId: val })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>
                <SelectContent className="z-[9999]">
                  <SelectItem value={UNASSIGNED_VALUE}>Unassigned</SelectItem>
                  {teachers.map((teacher) => {
                    const name = getTeacherDisplayName(teacher);
                    const email = getTeacherDisplayEmail(teacher);
                    return (
                      <SelectItem key={teacher.id} value={teacher.id}>
                        {name}
                        {email ? ` (${email})` : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Course Fee (৳)</Label>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={editForm.courseFee}
                  onChange={(e) =>
                    setEditForm({ ...editForm, courseFee: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Max Capacity</Label>
                <Input
                  type="number"
                  min={1}
                  max={500}
                  step={1}
                  value={editForm.maxCapacity}
                  onChange={(e) =>
                    setEditForm({ ...editForm, maxCapacity: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCourse(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={isUpdating}>
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* LATE-ASSIGN TEACHER MODAL (PATCH /api/v1/courses/:id/assign-teacher) */}
      <Dialog
        open={Boolean(assigningCourse)}
        onOpenChange={(open) => {
          if (!open) {
            setAssigningCourse(null);
            setAssignError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {assigningCourse?.teacher
                ? "Reassign Course Teacher"
                : "Assign Active Teacher"}
            </DialogTitle>
            <DialogDescription>
              Select an active teacher for{" "}
              <strong>{assigningCourse?.title}</strong>, or choose Unassigned to
              clear the assignment.
            </DialogDescription>
          </DialogHeader>

          {assignError && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{assignError}</span>
            </div>
          )}

          <div className="space-y-2 py-2">
            <Label>Active Teacher</Label>
            <Select
              value={assignTeacherId}
              onValueChange={setAssignTeacherId}
              disabled={isLoadingTeachers}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    isLoadingTeachers
                      ? "Loading active teachers..."
                      : "Select an active teacher..."
                  }
                />
              </SelectTrigger>
              <SelectContent className="z-[9999]">
                <SelectItem value={UNASSIGNED_VALUE}>Unassigned</SelectItem>
                {teachers.map((teacher) => {
                  const name = getTeacherDisplayName(teacher);
                  const email = getTeacherDisplayEmail(teacher);
                  return (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {name}
                      {email ? ` (${email})` : ""}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAssigningCourse(null)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAssignTeacherSave}
              disabled={isAssigningTeacher || isLoadingTeachers}
            >
              {isAssigningTeacher ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                "Save Assignment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* COURSE ROSTER MODAL (M9 Admin Roster Support) */}
      <Dialog
        open={Boolean(rosterCourse)}
        onOpenChange={(open) => !open && setRosterCourse(null)}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Roster — {rosterCourse?.title}</DialogTitle>
            <DialogDescription>
              Active students enrolled in this course.
            </DialogDescription>
          </DialogHeader>
          {isLoadingRoster ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : rosterError ? (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
              {rosterError}
            </div>
          ) : rosterItems.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No students enrolled in this course yet.
            </p>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Report</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rosterItems.map((item, idx) => (
                    <TableRow key={item.enrollmentId || item.id || idx}>
                      <TableCell className="font-medium">
                        {item.name || item.student?.user?.name || "Student"}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        {item.status || "ACTIVE"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {item.lastReport || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRosterCourse(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
