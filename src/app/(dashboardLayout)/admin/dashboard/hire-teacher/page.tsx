"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  careerService,
  CareerApplication,
  HireTeacherResponse,
} from "@/services/career.services";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  CheckCircle,
  Copy,
  UserPlus,
  AlertCircle,
  Check,
  ShieldAlert,
} from "lucide-react";

function HireTeacherContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get("applicationId") || "";

  const [reviewedApplicants, setReviewedApplicants] = useState<
    CareerApplication[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [formData, setFormData] = useState({
    applicationId: preselectedId,
    salary: "",
    bio: "",
  });

  const [hiredData, setHiredData] = useState<HireTeacherResponse | null>(null);

  const fetchApplicants = useCallback(async () => {
    setIsLoading(true);
    try {
      const appsRes = await careerService.getEligibleApplicants();
      const reviewedOnly = (Array.isArray(appsRes) ? appsRes : []).filter(
        (app) => app.status === "REVIEWED",
      );
      setReviewedApplicants(reviewedOnly);

      if (
        preselectedId &&
        reviewedOnly.some((app) => app.id === preselectedId)
      ) {
        setFormData((prev) =>
          prev.applicationId ? prev : { ...prev, applicationId: preselectedId },
        );
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load reviewed applicants."));
    } finally {
      setIsLoading(false);
    }
  }, [preselectedId]);

  useEffect(() => {
    fetchApplicants();
  }, [fetchApplicants]);

  const handleHire = async () => {
    if (isSubmitting) return;
    setError(null);

    if (!formData.applicationId) {
      setError("Please select a reviewed applicant.");
      return;
    }

    const salary = Number(formData.salary);
    if (
      formData.salary.trim() === "" ||
      !Number.isInteger(salary) ||
      salary < 0
    ) {
      setError("Monthly salary must be a non-negative whole number.");
      return;
    }

    const trimmedBio = formData.bio.trim();
    if (trimmedBio.length > 2000) {
      setError("Teacher bio cannot exceed 2000 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const successPayload = await careerService.hireApplicant(
        formData.applicationId,
        {
          salary,
          bio: trimmedBio || undefined,
        },
      );

      setHiredData({
        teacherName: successPayload.teacherName,
        email: successPayload.email,
        temporaryPassword: successPayload.temporaryPassword,
        requiresPasswordReset: successPayload.requiresPasswordReset ?? true,
      });
      setCopied(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to complete teacher hiring."));
      // Refresh list in case of 409 duplicate concurrent hire
      fetchApplicants();
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setError(
        "Clipboard access was blocked. Please manually select and copy the password.",
      );
    }
  };

  if (hiredData) {
    return (
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <Card className="border-green-200 bg-green-50/50">
          <CardHeader className="text-center pb-2">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <CardTitle className="text-2xl text-green-800">
              Teacher Hired Successfully!
            </CardTitle>
            <CardDescription className="text-green-700">
              {hiredData.teacherName} has been officially onboarded to AiMS
              Nation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="bg-white p-5 rounded-md border shadow-sm space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                One-Time Teacher Credentials
              </h3>

              <div>
                <Label className="text-xs text-muted-foreground">
                  Login Email
                </Label>
                <div className="font-medium mt-0.5">{hiredData.email}</div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">
                  Temporary Password (shown once — not stored)
                </Label>
                <div className="flex items-center mt-1">
                  <code className="bg-slate-100 px-3 py-2 rounded-l-md border border-r-0 text-base font-mono flex-1 break-all">
                    {hiredData.temporaryPassword}
                  </code>
                  <Button
                    onClick={() => copyToClipboard(hiredData.temporaryPassword)}
                    className="rounded-l-none border border-input shadow-none"
                    variant="secondary"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 mr-2 text-green-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" /> Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {hiredData.requiresPasswordReset && (
                <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Password Reset Required:</strong> Share this
                    one-time password securely. Instruct the teacher to sign in
                    and immediately update it under{" "}
                    <strong>Change Password</strong>.
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 justify-center">
              <Button
                onClick={() =>
                  router.push("/admin/dashboard/teachers-management")
                }
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                Open Teacher Directory
              </Button>
              <Button
                onClick={() =>
                  router.push("/admin/dashboard/courses-management")
                }
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                Go Assign a Course
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setHiredData(null);
                  setFormData({ applicationId: "", salary: "", bio: "" });
                  setError(null);
                  fetchApplicants();
                }}
              >
                Hire Another
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Onboard Teacher</h1>
        <p className="text-muted-foreground mt-2">
          Finalize reviewed applicants by setting their salary and generating
          their one-time system credentials.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="space-y-2">
            <Label>
              Select Applicant <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.applicationId}
              onValueChange={(val) =>
                setFormData({ ...formData, applicationId: val })
              }
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    isLoading
                      ? "Loading applicants..."
                      : "Select a reviewed applicant"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {reviewedApplicants.length > 0 ? (
                  reviewedApplicants.map((app) => (
                    <SelectItem key={app.id} value={app.id}>
                      {app.name} ({app.email})
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="no-data" disabled>
                    No pending reviewed applicants found.
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>
              Monthly Salary (৳) <span className="text-red-500">*</span>
            </Label>
            <Input
              type="number"
              min={0}
              step={1}
              placeholder="e.g. 15000"
              value={formData.salary}
              onChange={(e) =>
                setFormData({ ...formData, salary: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <Label>Teacher Bio (Optional, max 2000 chars)</Label>
            <Textarea
              maxLength={2000}
              placeholder="e.g. Expert in Robotics with 5 years teaching experience..."
              value={formData.bio}
              onChange={(e) =>
                setFormData({ ...formData, bio: e.target.value })
              }
            />
            <p className="text-xs text-muted-foreground">
              If left blank, a default bio will be generated based on their
              specialty.
            </p>
          </div>

          <Button
            className="w-full bg-indigo-600 hover:bg-indigo-700"
            onClick={handleHire}
            disabled={isSubmitting || isLoading}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing
                Hiring Transaction...
              </>
            ) : (
              <>
                <UserPlus className="mr-2 h-4 w-4" /> Officially Hire Teacher
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function HireTeacherPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[50vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <HireTeacherContent />
    </Suspense>
  );
}
