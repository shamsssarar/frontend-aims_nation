"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";
import {
  Check,
  X,
  ExternalLink,
  AlertCircle,
  Loader2,
  UserPlus,
} from "lucide-react";
import {
  careerService,
  CareerApplication,
  UpdatableCareerStatus,
} from "@/services/career.services";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { Button } from "@/components/ui/button";

export default function CareerManagementPage() {
  const [applications, setApplications] = useState<CareerApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchApplications = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await careerService.getAllApplications();
      setApplications(Array.isArray(response) ? response : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to fetch applications."),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // M8 compliant: only PENDING | REVIEWED | REJECTED allowed (never HIRED)
  const handleUpdateStatus = async (
    id: string,
    newStatus: UpdatableCareerStatus,
  ) => {
    if (updatingId) return;
    setUpdatingId(id);
    setFeedback(null);
    try {
      await careerService.updateApplicationStatus(id, newStatus);
      setFeedback({
        type: "success",
        text: `Application status updated to ${newStatus}.`,
      });
      await fetchApplications();
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(
          error,
          `Failed to mark application as ${newStatus}.`,
        ),
      });
    } finally {
      setUpdatingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <AiMSNationInlineLoader />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Career Management</h2>
        <p className="text-muted-foreground mt-2">
          Review incoming teacher applications, verify resumes, and proceed to
          hiring.
        </p>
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

      <div className="border rounded-lg shadow-sm bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b text-gray-600 font-medium">
              <tr>
                <th className="px-6 py-4">Applicant</th>
                <th className="px-6 py-4">Specialty &amp; Resume</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {applications.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-8 text-center text-gray-500"
                  >
                    No applications found.
                  </td>
                </tr>
              ) : (
                applications.map((app) => {
                  const isBusy = updatingId === app.id;
                  const safeResume =
                    app.resumeLink &&
                    /^https?:\/\//i.test(app.resumeLink.trim())
                      ? app.resumeLink.trim()
                      : null;

                  return (
                    <tr
                      key={app.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">
                          {app.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {app.email}
                          {app.phone ? ` • ${app.phone}` : ""}
                        </div>
                        {app.experience && (
                          <p className="text-xs text-slate-500 mt-1 max-w-md line-clamp-2">
                            {app.experience}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="text-xs font-semibold uppercase text-slate-700">
                          {app.specialty || "General"}
                        </div>
                        {safeResume && (
                          <a
                            href={safeResume}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-xs text-primary hover:underline mt-1"
                          >
                            View Resume{" "}
                            <ExternalLink className="h-3 w-3 ml-1" />
                          </a>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            app.status === "PENDING"
                              ? "bg-yellow-100 text-yellow-800"
                              : app.status === "REVIEWED"
                                ? "bg-blue-100 text-blue-800"
                                : app.status === "HIRED"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                          }`}
                        >
                          {app.status}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        {app.status === "HIRED" ? (
                          <span className="text-sm text-green-600 font-medium">
                            Active Teacher
                          </span>
                        ) : (
                          <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                            {app.status !== "REVIEWED" && (
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  handleUpdateStatus(app.id, "REVIEWED")
                                }
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <Check className="w-3.5 h-3.5 mr-1" />{" "}
                                    Review
                                  </>
                                )}
                              </Button>
                            )}

                            {app.status === "REVIEWED" && (
                              <Button
                                size="sm"
                                asChild
                                className="bg-indigo-600 hover:bg-indigo-700 text-white"
                              >
                                <Link
                                  href={`/admin/dashboard/hire-teacher?applicationId=${app.id}`}
                                >
                                  <UserPlus className="w-3.5 h-3.5 mr-1" /> Hire
                                </Link>
                              </Button>
                            )}

                            {app.status !== "REJECTED" && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() =>
                                  handleUpdateStatus(app.id, "REJECTED")
                                }
                                className="border-red-200 text-red-600 hover:bg-red-50"
                              >
                                <X className="w-3.5 h-3.5 mr-1" /> Reject
                              </Button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
