"use client";

import { useCallback, useEffect, useState } from "react";
import {
  teacherService,
  ActiveTeacher,
  getTeacherDisplayName,
  getTeacherDisplayEmail,
  getTeacherDisplayImage,
} from "@/services/teacher.services";
import { courseService } from "@/services/courses.services";
import { Course } from "@/types/course.types";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Briefcase,
  Mail,
  Phone,
  Edit,
  Banknote,
  AlertCircle,
  Loader2,
  BookPlus,
  X,
} from "lucide-react";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";

export default function TeachersManagementPage() {
  const [teachers, setTeachers] = useState<ActiveTeacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Edit Profile Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editingTeacher, setEditingTeacher] = useState({
    id: "",
    name: "",
    contactNo: "",
    salary: "",
  });

  // Assign Course Modal (Teacher Bar -> POST /api/v1/teachers/:id/assign-course)
  const [assignTarget, setAssignTarget] = useState<ActiveTeacher | null>(null);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [isLoadingCourses, setIsLoadingCourses] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Unassign in-flight key: `${teacherId}:${courseId}`
  const [unassigningKey, setUnassigningKey] = useState<string | null>(null);

  const fetchTeachers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await teacherService.getAllTeachers();
      setTeachers(Array.isArray(res) ? res : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to fetch teachers."),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  const fetchAssignableCourses = useCallback(async (includeAssigned: boolean) => {
    setIsLoadingCourses(true);
    setAssignError(null);
    try {
      const res = await courseService.getAllCourses({
        page: 1,
        limit: 100,
        unassigned: includeAssigned ? undefined : true,
      });
      setAvailableCourses(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      setAssignError(
        getApiErrorMessage(error, "Failed to load available courses."),
      );
      setAvailableCourses([]);
    } finally {
      setIsLoadingCourses(false);
    }
  }, []);

  const handleOpenAssignModal = (teacher: ActiveTeacher) => {
    setAssignTarget(teacher);
    setSelectedCourseId("");
    setShowAllCourses(false);
    setAssignError(null);
    fetchAssignableCourses(false);
  };

  const handleToggleShowAll = (nextValue: boolean) => {
    setShowAllCourses(nextValue);
    setSelectedCourseId("");
    fetchAssignableCourses(nextValue);
  };

  const handleAssignCourse = async () => {
    if (!assignTarget || isAssigning) return;
    if (!selectedCourseId) {
      setAssignError("Please select a course to assign.");
      return;
    }

    setIsAssigning(true);
    setAssignError(null);
    try {
      await teacherService.assignCourse(assignTarget.id, selectedCourseId);
      const assignedCourse = availableCourses.find(
        (c) => c.id === selectedCourseId,
      );
      setAssignTarget(null);
      setSelectedCourseId("");
      setFeedback({
        type: "success",
        text: `Assigned "${assignedCourse?.title || "course"}" to ${getTeacherDisplayName(assignTarget)}.`,
      });
      await fetchTeachers();
    } catch (error) {
      setAssignError(
        getApiErrorMessage(error, "Failed to assign course to teacher."),
      );
    } finally {
      setIsAssigning(false);
    }
  };

  const handleUnassignCourse = async (
    teacher: ActiveTeacher,
    courseId: string,
    courseTitle: string,
  ) => {
    const key = `${teacher.id}:${courseId}`;
    if (unassigningKey) return;
    if (
      !window.confirm(
        `Unassign "${courseTitle}" from ${getTeacherDisplayName(teacher)}? The course will become unassigned.`,
      )
    ) {
      return;
    }

    setUnassigningKey(key);
    setFeedback(null);
    try {
      await teacherService.unassignCourse(teacher.id, courseId);
      setFeedback({
        type: "success",
        text: `Unassigned "${courseTitle}" from ${getTeacherDisplayName(teacher)}.`,
      });
      await fetchTeachers();
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to unassign course."),
      });
    } finally {
      setUnassigningKey(null);
    }
  };

  const handleOpenEdit = (teacher: ActiveTeacher) => {
    setEditingTeacher({
      id: teacher.id,
      name: getTeacherDisplayName(teacher),
      contactNo: teacher.contactNo || "",
      salary:
        teacher.salary !== undefined && teacher.salary !== null
          ? String(teacher.salary)
          : "",
    });
    setEditError(null);
    setIsEditModalOpen(true);
  };

  const handleSaveUpdate = async () => {
    if (isUpdating) return;
    setEditError(null);

    const trimmedContact = editingTeacher.contactNo.trim();
    const trimmedSalary = editingTeacher.salary.trim();

    if (trimmedContact.length > 15) {
      setEditError("Contact number cannot exceed 15 characters.");
      return;
    }

    const payload: { contactNo?: string; salary?: number } = {};
    if (trimmedContact) {
      payload.contactNo = trimmedContact;
    }
    if (trimmedSalary !== "") {
      const parsedSalary = Number(trimmedSalary);
      if (!Number.isInteger(parsedSalary) || parsedSalary < 0) {
        setEditError("Monthly salary must be a non-negative whole number.");
        return;
      }
      payload.salary = parsedSalary;
    }

    if (Object.keys(payload).length === 0) {
      setEditError("Provide at least one field to update.");
      return;
    }

    setIsUpdating(true);
    try {
      await teacherService.updateTeacher(editingTeacher.id, payload);
      setIsEditModalOpen(false);
      setFeedback({
        type: "success",
        text: "Teacher profile updated successfully.",
      });
      fetchTeachers();
    } catch (error) {
      setEditError(
        getApiErrorMessage(error, "Failed to update teacher profile."),
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredTeachers = teachers.filter((teacher) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.trim().toLowerCase();
    const name = getTeacherDisplayName(teacher);
    const email = getTeacherDisplayEmail(teacher);
    return (
      name.toLowerCase().includes(query) || email.toLowerCase().includes(query)
    );
  });

  // Exclude courses already assigned to the selected teacher
  const assignedIdsForTarget = new Set(
    (assignTarget?.courses || []).map((c) => c.id),
  );
  const selectableCourses = availableCourses.filter(
    (c) => !assignedIdsForTarget.has(c.id),
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Teacher Directory
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage active teachers (newest hired first), assign or unassign
            courses, and update salaries.
          </p>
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
          <div className="flex items-center space-x-2 w-full md:w-1/3">
            <div className="relative w-full">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by name or email..."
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
                <TableHead>Teacher</TableHead>
                <TableHead>Assigned Courses</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead>Contact No.</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <AiMSNationInlineLoader />
                  </TableCell>
                </TableRow>
              ) : filteredTeachers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-32 text-center text-muted-foreground"
                  >
                    <Briefcase className="h-10 w-10 text-slate-200 mx-auto mb-2" />
                    No active teachers found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredTeachers.map((teacher) => {
                  const name = getTeacherDisplayName(teacher);
                  const email = getTeacherDisplayEmail(teacher);
                  const avatar = getTeacherDisplayImage(teacher);
                  const assignedCourses = teacher.courses || [];

                  return (
                    <TableRow key={teacher.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {avatar ? (
                            <img
                              src={avatar}
                              alt={name}
                              className="h-9 w-9 rounded-full object-cover border shrink-0"
                            />
                          ) : (
                            <div className="bg-indigo-100 p-2 rounded-full text-indigo-700 shrink-0">
                              <Briefcase className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-white truncate">
                              {name}
                            </div>
                            <div className="flex items-center text-muted-foreground text-xs truncate">
                              <Mail className="h-3 w-3 mr-1 shrink-0" />
                              {email || "N/A"}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        {assignedCourses.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">
                            No courses assigned
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5 max-w-xs">
                            {assignedCourses.map((course) => {
                              const key = `${teacher.id}:${course.id}`;
                              const isRemoving = unassigningKey === key;

                              return (
                                <span
                                  key={course.id}
                                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-xs font-medium"
                                >
                                  <span className="max-w-[160px] truncate">
                                    {course.title}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={Boolean(unassigningKey)}
                                    onClick={() =>
                                      handleUnassignCourse(
                                        teacher,
                                        course.id,
                                        course.title,
                                      )
                                    }
                                    title={`Unassign ${course.title}`}
                                    className="rounded-full p-0.5 hover:bg-primary/20 transition-colors disabled:opacity-50"
                                  >
                                    {isRemoving ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <X className="h-3 w-3" />
                                    )}
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="font-semibold text-slate-700">
                        ৳ {teacher.salary?.toLocaleString() || "0"}
                      </TableCell>

                      <TableCell className="text-sm text-slate-700">
                        {teacher.contactNo || "N/A"}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-primary border-primary/30 hover:bg-primary/10"
                            onClick={() => handleOpenAssignModal(teacher)}
                          >
                            <BookPlus className="h-4 w-4 mr-1" /> Assign Course
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50"
                            onClick={() => handleOpenEdit(teacher)}
                          >
                            <Edit className="h-4 w-4 mr-1" /> Edit
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ASSIGN COURSE TO TEACHER MODAL */}
      <Dialog
        open={Boolean(assignTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setAssignTarget(null);
            setAssignError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Course</DialogTitle>
            <DialogDescription>
              Assign an active course to{" "}
              <strong>
                {assignTarget ? getTeacherDisplayName(assignTarget) : ""}
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          {assignError && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{assignError}</span>
            </div>
          )}

          <div className="grid gap-4 py-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {showAllCourses
                  ? "Showing all active courses"
                  : "Showing unassigned courses only"}
              </span>
              <button
                type="button"
                className="text-primary font-medium hover:underline"
                onClick={() => handleToggleShowAll(!showAllCourses)}
              >
                {showAllCourses
                  ? "Show unassigned only"
                  : "Include assigned courses"}
              </button>
            </div>

            <div className="space-y-2">
              <Label>
                Select Course <span className="text-red-500">*</span>
              </Label>
              <Select
                value={selectedCourseId}
                onValueChange={setSelectedCourseId}
                disabled={isLoadingCourses}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isLoadingCourses
                        ? "Loading courses..."
                        : selectableCourses.length === 0
                          ? "No eligible courses available"
                          : "Choose a course..."
                    }
                  />
                </SelectTrigger>
                <SelectContent className="z-[9999]">
                  {selectableCourses.length > 0 ? (
                    selectableCourses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title} (৳ {course.courseFee?.toLocaleString()})
                        {course.teacher?.user?.name
                          ? ` — Currently: ${course.teacher.user.name}`
                          : " — Unassigned"}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="__none__" disabled>
                      {showAllCourses
                        ? "No active courses available"
                        : "All active courses already have a teacher"}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleAssignCourse}
              disabled={isAssigning || isLoadingCourses || !selectedCourseId}
            >
              {isAssigning ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Assigning...
                </>
              ) : (
                "Confirm Assignment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT TEACHER PROFILE MODAL */}
      <Dialog
        open={isEditModalOpen}
        onOpenChange={(open) => {
          setIsEditModalOpen(open);
          if (!open) setEditError(null);
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Teacher Profile</DialogTitle>
            <DialogDescription>
              Update details for {editingTeacher.name}.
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
              <Label>Monthly Salary (৳)</Label>
              <div className="relative">
                <Banknote className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="number"
                  min={0}
                  step={1}
                  placeholder="e.g. 20000"
                  className="pl-8"
                  value={editingTeacher.salary}
                  onChange={(e) =>
                    setEditingTeacher({
                      ...editingTeacher,
                      salary: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Contact Number (max 15 chars)</Label>
              <div className="relative">
                <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  maxLength={15}
                  placeholder="e.g. 01711..."
                  className="pl-8"
                  value={editingTeacher.contactNo}
                  onChange={(e) =>
                    setEditingTeacher({
                      ...editingTeacher,
                      contactNo: e.target.value,
                    })
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={handleSaveUpdate}
              disabled={isUpdating}
            >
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
    </div>
  );
}
