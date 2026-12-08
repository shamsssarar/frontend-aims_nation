"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { materialService } from "@/services/material.services";
import { ApiError, getApiErrorMessage } from "@/lib/axios/httpClient";
import { CourseMaterial } from "@/types/material.types";
import {
  FileText,
  Download,
  AlertCircle,
  FileQuestion,
  RefreshCw,
} from "lucide-react";

const SIGNED_URL_REFRESH_THRESHOLD_MS = 14 * 60 * 1000; // Refresh before 15-min Cloudinary expiry

interface CourseMaterialsSheetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string | null;
  courseTitle: string;
}

export function CourseMaterialsSheet({
  isOpen,
  onOpenChange,
  courseId,
  courseTitle,
}: CourseMaterialsSheetProps) {
  const [materials, setMaterials] = useState<CourseMaterial[] | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMaterials = useCallback(
    async (silent = false) => {
      if (!courseId) return null;
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const data = await materialService.getCourseMaterials(courseId);
        const list = Array.isArray(data) ? data : [];
        setMaterials(list);
        setFetchedAt(Date.now());
        return list;
      } catch (err) {
        if (err instanceof ApiError && err.status === 403) {
          setError(
            "Access denied. An active enrollment in this course is required to view materials.",
          );
        } else {
          setError(
            getApiErrorMessage(
              err,
              "Unable to load course materials at this time.",
            ),
          );
        }
        return null;
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [courseId],
  );

  useEffect(() => {
    if (!isOpen || !courseId) {
      setMaterials(null);
      setFetchedAt(0);
      setError(null);
      return;
    }

    loadMaterials(false);
  }, [isOpen, courseId, loadMaterials]);

  const handleOpenMaterial = async (file: CourseMaterial) => {
    let targetUrl = file.fileUrl;

    // Auto-refresh signed Cloudinary URLs if the drawer has stayed open > 14 minutes
    if (Date.now() - fetchedAt > SIGNED_URL_REFRESH_THRESHOLD_MS) {
      const freshList = await loadMaterials(true);
      const refreshed = freshList?.find((m) => m.id === file.id);
      if (refreshed?.fileUrl) {
        targetUrl = refreshed.fileUrl;
      }
    }

    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md overflow-y-auto">
        <SheetHeader className="mb-6">
          <div className="flex items-start justify-between gap-2 pr-6">
            <div>
              <SheetTitle className="text-2xl text-primary">
                Classroom Materials
              </SheetTitle>
              <SheetDescription>
                Files and documents for{" "}
                <span className="font-semibold text-foreground">
                  {courseTitle || "this course"}
                </span>
                . Download links stay active for 15 minutes.
              </SheetDescription>
            </div>
            <Button
              size="icon"
              variant="outline"
              title="Refresh download links"
              disabled={isLoading || isRefreshing}
              onClick={() => loadMaterials(true)}
              className="shrink-0"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
        </SheetHeader>

        <div className="flex flex-col gap-4">
          {isLoading && (
            <>
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </>
          )}

          {!isLoading && error && (
            <div className="flex flex-col items-center justify-center p-6 text-center bg-red-50 rounded-lg border border-red-100">
              <AlertCircle className="h-10 w-10 text-red-500 mb-2" />
              <p className="text-sm text-red-600 font-medium">{error}</p>
              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  onClick={() => loadMaterials(false)}
                >
                  Retry
                </Button>
                <Button
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-100"
                  onClick={() => onOpenChange(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}

          {!isLoading && !error && materials?.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center opacity-80">
              <div className="bg-muted p-4 rounded-full mb-3">
                <FileQuestion className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-foreground">No files yet</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-62.5">
                Your instructor hasn&apos;t uploaded any materials for this
                course yet.
              </p>
            </div>
          )}

          {!isLoading && !error && materials && materials.length > 0 && (
            <div className="space-y-3">
              {materials.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:border-primary hover:shadow-sm transition-all bg-card"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="bg-primary/10 p-2 rounded text-primary shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="truncate">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {file.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Added {new Date(file.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <Button
                    size="icon"
                    variant="ghost"
                    title="Open / Download Material"
                    disabled={isRefreshing}
                    onClick={() => handleOpenMaterial(file)}
                    className="text-secondary hover:text-secondary hover:bg-secondary/10 shrink-0 ml-2"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
