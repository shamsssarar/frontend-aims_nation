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
import { Input } from "@/components/ui/input";
import {
  Search,
  GraduationCap,
  Mail,
  Phone,
  Edit,
  UserCircle,
  BookPlus,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { studentServices } from "@/services/student.services";
import { courseService } from "@/services/courses.services";
import { enrollmentService } from "@/services/enrollment.services";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { Course } from "@/types/course.types";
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
import { Label } from "@/components/ui/label";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";

export default function StudentsManagementPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Edit Student Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editingStudent, setEditingStudent] = useState({
    id: "",
    name: "",
    contactNo: "",
    bloodGroup: "",
  });

  // Manual Enrollment Modal (M7: waiveFee / paymentMethod + 409 capacity)
  const [enrollStudent, setEnrollStudent] = useState<any | null>(null);
  const [enrollForm, setEnrollForm] = useState({
    courseId: "",
    mode: "COMPLIMENTARY" as "COMPLIMENTARY" | "WAIVED" | "OFFLINE_PAID",
    paymentMethod: "CASH",
  });
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const fetchStudents = useCallback(async () => {
    setIsLoading(true);
    try {
      const [studentsRes, coursesRes] = await Promise.all([
        studentServices.getAllStudents(),
        courseService.getAllCourses({ page: 1, limit: 100 }),
      ]);
      setStudents(Array.isArray(studentsRes) ? studentsRes : []);
      setCourses(Array.isArray(coursesRes.data) ? coursesRes.data : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to fetch student directory."),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleOpenEdit = (student: any) => {
    const cleanContact =
      typeof student.contactNo === "string" && student.contactNo !== "N/A"
        ? student.contactNo
        : "";
    const cleanBlood =
      typeof student.bloodGroup === "string" && student.bloodGroup !== "N/A"
        ? student.bloodGroup
        : "";

    setEditingStudent({
      id: student.id,
      name: student.name || student.user?.name || "Student",
      contactNo: cleanContact,
      bloodGroup: cleanBlood,
    });
    setEditError(null);
    setIsEditModalOpen(true);
  };

  const handleSaveUpdate = async () => {
    if (isUpdating) return;
    const contact = editingStudent.contactNo.trim();
    const blood = editingStudent.bloodGroup.trim();

    if (contact.length > 15) {
      setEditError("Contact number cannot exceed 15 characters.");
      return;
    }

    setIsUpdating(true);
    setEditError(null);
    try {
      await studentServices.updateStudent(editingStudent.id, {
        contactNo: contact || undefined,
        bloodGroup: blood || undefined,
      });

      setIsEditModalOpen(false);
      setFeedback({
        type: "success",
        text: "Student profile updated successfully.",
      });
      fetchStudents();
    } catch (error) {
      setEditError(
        getApiErrorMessage(error, "Failed to update student profile."),
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleManualEnroll = async () => {
    if (!enrollStudent || isEnrolling) return;
    if (!enrollForm.courseId) {
      setEnrollError("Please select a course.");
      return;
    }
    if (
      enrollForm.mode === "OFFLINE_PAID" &&
      !enrollForm.paymentMethod.trim()
    ) {
      setEnrollError("Please enter the offline payment method (e.g. CASH).");
      return;
    }

    setIsEnrolling(true);
    setEnrollError(null);
    try {
      const payload: {
        studentId: string;
        courseId: string;
        waiveFee?: boolean;
        paymentMethod?: string;
      } = {
        studentId: enrollStudent.id,
        courseId: enrollForm.courseId,
      };

      if (enrollForm.mode === "WAIVED") {
        payload.waiveFee = true;
      } else if (enrollForm.mode === "OFFLINE_PAID") {
        payload.paymentMethod = enrollForm.paymentMethod.trim().slice(0, 50);
      }

      await enrollmentService.createEnrollment(payload);
      setEnrollStudent(null);
      setFeedback({
        type: "success",
        text: `Enrolled ${enrollStudent.name || enrollStudent.user?.name || "student"} successfully.`,
      });
    } catch (error) {
      setEnrollError(
        getApiErrorMessage(error, "Failed to manually enroll student."),
      );
    } finally {
      setIsEnrolling(false);
    }
  };

  const filteredStudents = students.filter((student) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.trim().toLowerCase();
    const name = student.name || student.user?.name || "";
    const email = student.email || student.user?.email || "";
    return (
      name.toLowerCase().includes(query) || email.toLowerCase().includes(query)
    );
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Student Directory
          </h1>
          <p className="text-muted-foreground mt-2">
            View learners, update student profiles, and perform manual course
            enrollments.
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
                placeholder="Search students by name or email..."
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
                <TableHead>Student Name</TableHead>
                <TableHead>Account Email</TableHead>
                <TableHead>Contact No.</TableHead>
                <TableHead>Blood Group</TableHead>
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
              ) : filteredStudents.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-32 text-center text-muted-foreground"
                  >
                    <GraduationCap className="h-10 w-10 text-slate-200 mx-auto mb-2" />
                    No students found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredStudents.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className="bg-indigo-100 p-2 rounded-full text-indigo-700">
                          <GraduationCap className="h-4 w-4" />
                        </div>
                        {student.name || student.user?.name || "Unknown"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center text-muted-foreground text-sm">
                        <Mail className="h-3 w-3 mr-2" />
                        {student.email || student.user?.email || "N/A"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="flex items-center text-muted-foreground">
                        <Phone className="h-3 w-3 mr-2" />
                        {student.contactNo || "N/A"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {student.bloodGroup || "N/A"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50"
                          onClick={() => {
                            setEnrollStudent(student);
                            setEnrollForm({
                              courseId: "",
                              mode: "COMPLIMENTARY",
                              paymentMethod: "CASH",
                            });
                            setEnrollError(null);
                          }}
                        >
                          <BookPlus className="h-4 w-4 mr-1" /> Enroll
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50"
                          onClick={() => handleOpenEdit(student)}
                        >
                          <Edit className="h-4 w-4 mr-1" /> Edit
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* EDIT STUDENT MODAL */}
      <Dialog
        open={isEditModalOpen}
        onOpenChange={(open) => {
          setIsEditModalOpen(open);
          if (!open) setEditError(null);
        }}
      >
        <DialogContent className="sm:max-w-106.25">
          <DialogHeader>
            <DialogTitle>Edit Student Profile</DialogTitle>
            <DialogDescription>
              Update contact and blood group information for{" "}
              {editingStudent.name}.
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
              <Label>Blood Group</Label>
              <div className="relative">
                <UserCircle className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="e.g. O+, A-, B+"
                  maxLength={10}
                  className="pl-8"
                  value={editingStudent.bloodGroup}
                  onChange={(e) =>
                    setEditingStudent({
                      ...editingStudent,
                      bloodGroup: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Contact Number</Label>
              <div className="relative">
                <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="e.g. 01711..."
                  maxLength={15}
                  className="pl-8"
                  value={editingStudent.contactNo}
                  onChange={(e) =>
                    setEditingStudent({
                      ...editingStudent,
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

      {/* MANUAL ENROLLMENT MODAL (M7) */}
      <Dialog
        open={Boolean(enrollStudent)}
        onOpenChange={(open) => !open && setEnrollStudent(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Manual Course Enrollment</DialogTitle>
            <DialogDescription>
              Enroll {enrollStudent?.name || enrollStudent?.user?.name} into an
              active course. Capacity limits are enforced automatically.
            </DialogDescription>
          </DialogHeader>

          {enrollError && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{enrollError}</span>
            </div>
          )}

          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>
                Course <span className="text-red-500">*</span>
              </Label>
              <Select
                value={enrollForm.courseId}
                onValueChange={(val) =>
                  setEnrollForm({ ...enrollForm, courseId: val })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a course..." />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title} (৳ {course.courseFee?.toLocaleString()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Billing Mode</Label>
              <Select
                value={enrollForm.mode}
                onValueChange={(val) =>
                  setEnrollForm({
                    ...enrollForm,
                    mode: val as "COMPLIMENTARY" | "WAIVED" | "OFFLINE_PAID",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="COMPLIMENTARY">
                    Complimentary Admin Enroll (৳0 — does not inflate revenue)
                  </SelectItem>
                  <SelectItem value="WAIVED">
                    Scholarship / Waive Fee (cancels pending invoices, ৳0)
                  </SelectItem>
                  <SelectItem value="OFFLINE_PAID">
                    Offline Payment Collected (records course fee in revenue)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {enrollForm.mode === "OFFLINE_PAID" && (
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Input
                  maxLength={50}
                  placeholder="e.g. CASH, BANK_TRANSFER, BKASH_MANUAL"
                  value={enrollForm.paymentMethod}
                  onChange={(e) =>
                    setEnrollForm({
                      ...enrollForm,
                      paymentMethod: e.target.value,
                    })
                  }
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEnrollStudent(null)}>
              Cancel
            </Button>
            <Button onClick={handleManualEnroll} disabled={isEnrolling}>
              {isEnrolling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                  Enrolling...
                </>
              ) : (
                "Confirm Enrollment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
