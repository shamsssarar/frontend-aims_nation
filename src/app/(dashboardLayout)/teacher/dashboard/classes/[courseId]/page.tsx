"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  FileText,
  Users,
  UploadCloud,
  Download,
  PenSquare,
  Loader2,
  X,
  Trash2,
  RefreshCw,
  ShieldAlert,
  AlertCircle,
  ClipboardCheck,
} from "lucide-react";
import {
  materialService,
  validateMaterialFile,
} from "@/services/material.services";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { courseService } from "@/services/courses.services";
import {
  weeklyReportService,
  WeeklyReport,
} from "@/services/weekyReports.services";
import { ApiError, getApiErrorMessage } from "@/lib/axios/httpClient";
import { Course } from "@/types/course.types";
import { CourseMaterial } from "@/types/material.types";

const SIGNED_URL_REFRESH_THRESHOLD_MS = 14 * 60 * 1000;

export default function ClassControlCenter() {
  const params = useParams();
  const courseId = params.courseId as string;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [courseData, setCourseData] = useState<Course | null>(null);
  const [accessError, setAccessError] = useState<{
    status: number;
    message: string;
  } | null>(null);

  // Materials state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileTitle, setFileTitle] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [materialsFetchedAt, setMaterialsFetchedAt] = useState<number>(0);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(true);
  const [isRefreshingLinks, setIsRefreshingLinks] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Roster & Reports state
  const [roster, setRoster] = useState<any[]>([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(true);
  const [courseReports, setCourseReports] = useState<WeeklyReport[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);

  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportForm, setReportForm] = useState({
    behaviorStatus: "NORMAL",
    daysPresent: "1",
    daysAbsent: "0",
    examScore: "",
    teacherComments: "",
  });

  const fetchMaterials = useCallback(
    async (silent = false) => {
      if (!courseId) return null;
      if (silent) {
        setIsRefreshingLinks(true);
      } else {
        setIsLoadingMaterials(true);
      }
      try {
        const res = await materialService.getCourseMaterials(courseId);
        const list = Array.isArray(res) ? res : [];
        setMaterials(list);
        setMaterialsFetchedAt(Date.now());
        return list;
      } catch (error) {
        if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
          setAccessError({
            status: error.status,
            message: error.message,
          });
        }
        return null;
      } finally {
        setIsLoadingMaterials(false);
        setIsRefreshingLinks(false);
      }
    },
    [courseId],
  );

  const fetchRoster = useCallback(async () => {
    if (!courseId) return;
    setIsLoadingRoster(true);
    try {
      const res = await courseService.getCourseRoster(courseId);
      setRoster(Array.isArray(res) ? res : []);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
        setAccessError({
          status: error.status,
          message: error.message,
        });
      }
    } finally {
      setIsLoadingRoster(false);
    }
  }, [courseId]);

  const fetchCourseReports = useCallback(async () => {
    if (!courseId) return;
    setIsLoadingReports(true);
    try {
      const res = await weeklyReportService.getCourseReports(courseId);
      setCourseReports(Array.isArray(res) ? res : []);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
        setAccessError({
          status: error.status,
          message: error.message,
        });
      }
    } finally {
      setIsLoadingReports(false);
    }
  }, [courseId]);

  const fetchCourseDetails = useCallback(async () => {
    if (!courseId) return;
    try {
      const data = await courseService.getCourseById(courseId);
      setCourseData(data);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
        setAccessError({
          status: error.status,
          message: error.message,
        });
      }
    }
  }, [courseId]);

  useEffect(() => {
    setAccessError(null);
    fetchCourseDetails();
    fetchMaterials(false);
    fetchRoster();
    fetchCourseReports();
  }, [fetchCourseDetails, fetchMaterials, fetchRoster, fetchCourseReports]);

  const handleFileSelect = (file: File | undefined) => {
    if (!file) return;
    setUploadFeedback(null);

    const validationError = validateMaterialFile(file);
    if (validationError) {
      setUploadFeedback({ type: "error", text: validationError });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setSelectedFile(file);
    const baseName = file.name.replace(/\.[^.]+$/, "");
    setFileTitle(baseName);
  };

  const handleUpload = async () => {
    if (isUploading) return;
    if (!selectedFile || !fileTitle.trim()) {
      setUploadFeedback({
        type: "error",
        text: "Please select a file and provide a document title.",
      });
      return;
    }

    const validationError = validateMaterialFile(selectedFile);
    if (validationError) {
      setUploadFeedback({ type: "error", text: validationError });
      return;
    }

    try {
      setIsUploading(true);
      setUploadFeedback(null);

      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("title", fileTitle.trim());
      formData.append("courseId", courseId);

      const uploaded = await materialService.uploadMaterial(formData);
      setUploadFeedback({
        type: "success",
        text: "Material uploaded successfully.",
      });

      setSelectedFile(null);
      setFileTitle("");
      if (fileInputRef.current) fileInputRef.current.value = "";

      if (uploaded?.id) {
        setMaterials((prev) => [uploaded, ...prev]);
        setMaterialsFetchedAt(Date.now());
      } else {
        fetchMaterials(true);
      }
    } catch (error) {
      setUploadFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to upload material."),
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenMaterial = async (file: CourseMaterial) => {
    let url = file.fileUrl;
    if (Date.now() - materialsFetchedAt > SIGNED_URL_REFRESH_THRESHOLD_MS) {
      const refreshed = await fetchMaterials(true);
      const match = refreshed?.find((m) => m.id === file.id);
      if (match?.fileUrl) url = match.fileUrl;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    if (!window.confirm("Are you sure you want to delete this material?")) {
      return;
    }

    setDeletingId(id);
    setUploadFeedback(null);
    try {
      await materialService.deleteMaterial(id);
      setMaterials((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setUploadFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to delete material."),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleReportSubmit = async () => {
    if (!selectedStudent || isSubmittingReport) return;

    const daysPresent = Number(reportForm.daysPresent);
    const daysAbsent = Number(reportForm.daysAbsent);
    const hasExamScore = reportForm.examScore.trim() !== "";
    const examScore = hasExamScore ? Number(reportForm.examScore) : undefined;

    if (!Number.isInteger(daysPresent) || daysPresent < 0 || daysPresent > 7) {
      setReportError("Days present must be a whole number between 0 and 7.");
      return;
    }
    if (!Number.isInteger(daysAbsent) || daysAbsent < 0 || daysAbsent > 7) {
      setReportError("Days absent must be a whole number between 0 and 7.");
      return;
    }
    if (
      examScore !== undefined &&
      (!Number.isFinite(examScore) || examScore < 0 || examScore > 100)
    ) {
      setReportError("Exam score must be between 0 and 100.");
      return;
    }

    setIsSubmittingReport(true);
    setReportError(null);
    try {
      await weeklyReportService.submitWeeklyReport({
        courseId,
        studentId: selectedStudent.studentId,
        behaviorStatus: reportForm.behaviorStatus,
        daysPresent,
        daysAbsent,
        examScore,
        teacherComments:
          reportForm.teacherComments.trim() === ""
            ? undefined
            : reportForm.teacherComments.trim(),
        weekStartDate: new Date().toISOString(),
      });

      setIsReportModalOpen(false);
      setSelectedStudent(null);
      fetchRoster();
      fetchCourseReports();
    } catch (error) {
      setReportError(
        getApiErrorMessage(error, "Failed to submit weekly report."),
      );
    } finally {
      setIsSubmittingReport(false);
    }
  };

  if (accessError) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 bg-white dark:bg-slate-950 rounded-2xl border border-red-200 text-center space-y-4">
        <ShieldAlert className="h-12 w-12 text-red-500 mx-auto" />
        <h2 className="text-2xl font-bold">
          {accessError.status === 403 ? "Access Denied" : "Course Not Found"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {accessError.status === 403
            ? "You can only manage courses assigned to you."
            : accessError.message || "This course is unavailable or archived."}
        </p>
        <Button asChild>
          <Link href="/teacher/dashboard/classes">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to My Classes
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="-ml-3 mb-2 text-muted-foreground"
          >
            <Link href="/teacher/dashboard/classes">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Classes
            </Link>
          </Button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              {courseData?.title || "Loading Course..."}
            </h2>
            <p className="text-muted-foreground mt-1">
              {courseData?.maxCapacity
                ? `Capacity: ${roster.length} / ${courseData.maxCapacity} enrolled`
                : "Class Management Hub"}
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="materials" className="w-full">
        <TabsList className="grid w-full max-w-lg grid-cols-3">
          <TabsTrigger value="materials">
            <FileText className="mr-2 h-4 w-4" />
            Study Materials
          </TabsTrigger>
          <TabsTrigger value="students">
            <Users className="mr-2 h-4 w-4" />
            Student Roster
          </TabsTrigger>
          <TabsTrigger value="reports">
            <ClipboardCheck className="mr-2 h-4 w-4" />
            Reports ({courseReports.length})
          </TabsTrigger>
        </TabsList>

        {/* --- TAB 1: MATERIALS --- */}
        <TabsContent
          value="materials"
          className="mt-6 space-y-6 animate-in fade-in duration-500"
        >
          {uploadFeedback && (
            <div
              className={`p-3 rounded-md text-sm flex items-center gap-2 ${
                uploadFeedback.type === "error"
                  ? "bg-red-50 border border-red-200 text-red-700"
                  : "bg-green-50 border border-green-200 text-green-700"
              }`}
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{uploadFeedback.text}</span>
            </div>
          )}

          <Card
            className={
              selectedFile
                ? "border-primary border-2"
                : "border-dashed border-2 bg-primary/5"
            }
          >
            <CardContent className="flex flex-col items-center justify-center py-8 text-center">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />

              {!selectedFile ? (
                <>
                  <div className="h-14 w-14 bg-primary/20 rounded-full flex items-center justify-center mb-4">
                    <UploadCloud className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold">Upload New Material</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-4">
                    Allowed formats: PDF, JPG, PNG, WEBP (max 10 MB). Stored
                    privately with signed access for enrolled students.
                  </p>
                  <Button onClick={() => fileInputRef.current?.click()}>
                    Select File
                  </Button>
                </>
              ) : (
                <div className="w-full max-w-md space-y-4 text-left">
                  <div className="flex items-center justify-between p-3 bg-muted rounded-md border">
                    <div className="flex items-center space-x-3 overflow-hidden">
                      <FileText className="h-5 w-5 text-primary shrink-0" />
                      <span className="text-sm font-medium truncate">
                        {selectedFile.name}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-red-500"
                      onClick={() => {
                        setSelectedFile(null);
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="title">Document Title</Label>
                    <Input
                      id="title"
                      value={fileTitle}
                      onChange={(e) => setFileTitle(e.target.value)}
                      placeholder="e.g. Week 1 Syllabus"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      className="w-full"
                      onClick={handleUpload}
                      disabled={isUploading || !fileTitle.trim()}
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                          Uploading to Cloud...
                        </>
                      ) : (
                        "Confirm Upload"
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Uploaded Files</CardTitle>
                <CardDescription>
                  Signed download links remain valid for 15 minutes.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={isLoadingMaterials || isRefreshingLinks}
                onClick={() => fetchMaterials(true)}
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${isRefreshingLinks ? "animate-spin" : ""}`}
                />
                Refresh Links
              </Button>
            </CardHeader>
            <CardContent>
              {isLoadingMaterials ? (
                <div className="flex justify-center p-4">
                  <Loader2 className="animate-spin h-6 w-6 text-primary" />
                </div>
              ) : materials.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center p-4">
                  No materials uploaded yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {materials.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center space-x-3 overflow-hidden">
                        <div className="p-2 bg-secondary/20 rounded text-secondary shrink-0">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="truncate">
                          <p className="font-medium text-sm truncate">
                            {file.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Uploaded{" "}
                            {new Date(file.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Open / Download Material"
                          disabled={isRefreshingLinks}
                          onClick={() => handleOpenMaterial(file)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={deletingId === file.id}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDelete(file.id)}
                        >
                          {deletingId === file.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- TAB 2: STUDENT ROSTER & REPORTS --- */}
        <TabsContent
          value="students"
          className="mt-6 animate-in fade-in duration-500"
        >
          <Card>
            <CardHeader>
              <CardTitle>Class Roster</CardTitle>
              <CardDescription>
                Manage your active students and submit weekly performance
                reports.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Report</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingRoster ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                        <Loader2 className="animate-spin h-6 w-6 text-primary mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : roster.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No students enrolled in this class yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    roster.map((student) => (
                      <TableRow key={student.enrollmentId || student.studentId}>
                        <TableCell className="font-medium">
                          {student.name}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              student.status === "ACTIVE"
                                ? "bg-green-50 text-green-700 border-green-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            {student.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {student.lastReport === "Pending" ? (
                            <span className="text-amber-600 font-medium flex items-center">
                              <PenSquare className="mr-1 h-3 w-3" /> Due This
                              Week
                            </span>
                          ) : (
                            <span className="text-green-600 font-medium">
                              {student.lastReport}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {student.status !== "ACTIVE" ? (
                            <span className="text-xs text-muted-foreground">
                              Inactive
                            </span>
                          ) : student.lastReport === "Pending" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedStudent(student);
                                setReportError(null);
                                setReportForm({
                                  behaviorStatus: "NORMAL",
                                  daysPresent: "1",
                                  daysAbsent: "0",
                                  examScore: "",
                                  teacherComments: "",
                                });
                                setIsReportModalOpen(true);
                              }}
                            >
                              Write Report
                            </Button>
                          ) : (
                            <span className="text-sm text-muted-foreground font-medium">
                              Submitted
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

          <Dialog
            open={isReportModalOpen}
            onOpenChange={(open) => {
              setIsReportModalOpen(open);
              if (!open) setReportError(null);
            }}
          >
            <DialogContent className="sm:max-w-106.25">
              <DialogHeader>
                <DialogTitle>
                  Weekly Report: {selectedStudent?.name}
                </DialogTitle>
                <DialogDescription>
                  Submit the performance report for this week.
                </DialogDescription>
              </DialogHeader>

              {reportError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{reportError}</span>
                </div>
              )}

              <div className="grid gap-4 py-2">
                <div className="space-y-2">
                  <Label>Behavior &amp; Engagement</Label>
                  <Select
                    value={reportForm.behaviorStatus}
                    onValueChange={(val) =>
                      setReportForm({
                        ...reportForm,
                        behaviorStatus: val,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EXCEPTIONAL">Exceptional</SelectItem>
                      <SelectItem value="NORMAL">Normal / Good</SelectItem>
                      <SelectItem value="NEEDS_ATTENTION">
                        Needs Attention
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <Label>Days Present</Label>
                    <Input
                      type="number"
                      min={0}
                      max={7}
                      step={1}
                      value={reportForm.daysPresent}
                      onChange={(e) =>
                        setReportForm({
                          ...reportForm,
                          daysPresent: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Days Absent</Label>
                    <Input
                      type="number"
                      min={0}
                      max={7}
                      step={1}
                      value={reportForm.daysAbsent}
                      onChange={(e) =>
                        setReportForm({
                          ...reportForm,
                          daysAbsent: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Exam Score</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      placeholder="Opt."
                      value={reportForm.examScore}
                      onChange={(e) =>
                        setReportForm({
                          ...reportForm,
                          examScore: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Teacher Comments (Optional)</Label>
                  <Textarea
                    placeholder="Add specific notes about their progress this week..."
                    value={reportForm.teacherComments}
                    onChange={(e) =>
                      setReportForm({
                        ...reportForm,
                        teacherComments: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsReportModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleReportSubmit}
                  disabled={isSubmittingReport}
                >
                  {isSubmittingReport ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                      Submitting...
                    </>
                  ) : (
                    "Save Report"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* --- TAB 3: SUBMITTED REPORTS HISTORY (H1 compliant: student.user.name only) --- */}
        <TabsContent
          value="reports"
          className="mt-6 animate-in fade-in duration-500"
        >
          <Card>
            <CardHeader>
              <CardTitle>Submitted Weekly Reports</CardTitle>
              <CardDescription>
                Historical weekly evaluations for this course.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Week</TableHead>
                    <TableHead>Attendance</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Behavior</TableHead>
                    <TableHead>Comments</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingReports ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                        <Loader2 className="animate-spin h-6 w-6 text-primary mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : courseReports.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No weekly reports submitted for this course yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    courseReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium">
                          {report.student?.user?.name || "Student"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(report.weekStartDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-sm">
                          {report.daysPresent}P / {report.daysAbsent}A
                        </TableCell>
                        <TableCell className="text-sm">
                          {report.examScore ?? "—"}
                        </TableCell>
                        <TableCell className="text-xs font-medium">
                          {report.behaviorStatus?.replace(/_/g, " ") || "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                          {report.teacherComments || "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
