"use client";

import { useCallback, useRef, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/authClient";
import { profileService } from "@/services/profile.services";
import { studentServices } from "@/services/student.services";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BookOpen,
  Mail,
  User as UserIcon,
  Presentation,
  Users,
  Loader2,
  Camera,
  AlertCircle,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";

const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (C6 / M11)
const AVATAR_ALLOWED_MIMES = ["image/jpeg", "image/png", "image/webp"];
const AVATAR_ALLOWED_EXTS = [".jpg", ".jpeg", ".png", ".webp"];

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending: isAuthPending } = useSession();

  const [profileData, setProfileData] = useState<any>(null);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchMyProfileData = useCallback(async () => {
    setIsDataLoading(true);
    setLoadError(null);
    try {
      const data = await profileService.getProfile();
      setProfileData(data);
    } catch (error) {
      setLoadError(
        getApiErrorMessage(error, "Failed to load your profile data."),
      );
    } finally {
      setIsDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthPending) return;

    if (!session?.user) {
      router.replace("/login?callbackUrl=%2Fmy-profile");
      return;
    }

    fetchMyProfileData();
  }, [session, isAuthPending, router, fetchMyProfileData]);

  const role = (
    profileData?.user?.role ||
    (session?.user as any)?.role ||
    ""
  ).toUpperCase();

  if (isAuthPending || isDataLoading) {
    return (
      <div className="w-full h-[60vh] flex flex-col items-center justify-center">
        <AiMSNationInlineLoader />
      </div>
    );
  }

  if (loadError || !profileData) {
    return (
      <div className="max-w-lg mx-auto my-16 p-6 bg-white dark:bg-slate-950 rounded-2xl border border-red-200 text-center space-y-4">
        <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold">Could not load profile</h2>
        <p className="text-sm text-muted-foreground">
          {loadError || "Profile data is unavailable right now."}
        </p>
        <Button onClick={fetchMyProfileData}>Try Again</Button>
      </div>
    );
  }

  return (
    <main className="max-w-7xl mx-auto p-6 w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            My Account
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage your profile, avatar, and platform activities.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/change-password">
            <KeyRound className="h-4 w-4 mr-2" /> Change Password
          </Link>
        </Button>
      </div>

      {(role === "STUDENT" || role === "USER") && (
        <StudentProfile data={profileData} onProfileUpdated={fetchMyProfileData} />
      )}
      {role === "TEACHER" && (
        <TeacherProfile data={profileData} onAvatarUpdated={fetchMyProfileData} />
      )}
      {role === "ADMIN" && (
        <AdminProfile data={profileData} onAvatarUpdated={fetchMyProfileData} />
      )}
    </main>
  );
}

function ProfileAvatar({
  user,
  borderClass,
  roleBadgeClass,
  onUploaded,
}: {
  user: any;
  borderClass: string;
  roleBadgeClass: string;
  onUploaded: () => void;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    const lower = file.name.toLowerCase();
    const validExt = AVATAR_ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
    const validMime = !file.type || AVATAR_ALLOWED_MIMES.includes(file.type);
    if (!validExt || !validMime) {
      setUploadError("Only JPG, PNG, or WEBP images are allowed (SVG blocked).");
      e.target.value = "";
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setUploadError("Profile image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append("image", file);
      await profileService.uploadImage(formData);
      onUploaded();
    } catch (error) {
      setUploadError(
        getApiErrorMessage(error, "Failed to upload image. Please try again."),
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative w-24 h-24 mb-4 group cursor-pointer"
        onClick={() => !isUploading && fileInputRef.current?.click()}
      >
        <div
          className={`w-full h-full bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center overflow-hidden transition-all ${borderClass}`}
        >
          {isUploading ? (
            <Loader2 className="w-8 h-8 text-[#6A8D52] animate-spin" />
          ) : user?.image ? (
            <img
              src={user.image}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          ) : (
            <UserIcon className="w-10 h-10 text-slate-400" />
          )}
        </div>

        {!isUploading && (
          <div className="absolute inset-0 bg-black/50 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="w-6 h-6 text-white mb-1" />
            <span className="text-[10px] text-white font-semibold uppercase tracking-wider">
              Change
            </span>
          </div>
        )}

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
        />
      </div>

      {uploadError && (
        <p className="text-xs text-red-600 text-center mb-2">{uploadError}</p>
      )}

      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
        {user?.name}
      </h2>
      <span
        className={`mt-1 px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wider ${roleBadgeClass}`}
      >
        {user?.role || "STUDENT"}
      </span>

      <div className="w-full mt-6 space-y-3">
        <div className="flex items-center text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 p-3 rounded-lg">
          <Mail className="w-4 h-4 mr-3 text-slate-400 shrink-0" />
          <span className="truncate">{user?.email}</span>
        </div>
      </div>
    </div>
  );
}

function StudentProfile({
  data,
  onProfileUpdated,
}: {
  data: any;
  onProfileUpdated: () => void;
}) {
  const { user, enrollments } = data;
  const router = useRouter();
  const [loadingCourseId, setLoadingCourseId] = useState<string | null>(null);

  const [contactNo, setContactNo] = useState(data.contactNo || "");
  const [bloodGroup, setBloodGroup] = useState(data.bloodGroup || "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = data.id || user?.id;
    if (!targetId || isSaving) return;

    const trimmedContact = contactNo.trim();
    if (trimmedContact.length > 15) {
      setSaveMessage({
        type: "error",
        text: "Contact number cannot exceed 15 characters.",
      });
      return;
    }

    setIsSaving(true);
    setSaveMessage(null);
    try {
      await studentServices.updateStudent(targetId, {
        contactNo: trimmedContact || undefined,
        bloodGroup: bloodGroup.trim() || undefined,
      });
      setSaveMessage({
        type: "success",
        text: "Profile details updated successfully.",
      });
      onProfileUpdated();
    } catch (err) {
      setSaveMessage({
        type: "error",
        text: getApiErrorMessage(err, "Failed to update student profile."),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="col-span-1 space-y-6">
        <div className="bg-white dark:bg-slate-950 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 h-fit">
          <ProfileAvatar
            user={user}
            borderClass="border-2 border-transparent group-hover:border-[#6A8D52]"
            roleBadgeClass="bg-[#6A8D52]/10 text-[#6A8D52]"
            onUploaded={onProfileUpdated}
          />
          {data.schoolGrade && (
            <div className="mt-3 text-center text-xs text-slate-500">
              Grade: <strong>{data.schoolGrade}</strong>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-950 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold mb-4">Contact &amp; Medical Info</h3>
          {saveMessage && (
            <div
              className={`mb-4 p-2.5 rounded-md text-xs flex items-center gap-2 ${
                saveMessage.type === "success"
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-red-50 text-red-700 border border-red-200"
              }`}
            >
              {saveMessage.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{saveMessage.text}</span>
            </div>
          )}
          <form onSubmit={handleSaveDetails} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="stu-contact">Contact Number</Label>
              <Input
                id="stu-contact"
                maxLength={15}
                placeholder="e.g. 01711..."
                value={contactNo}
                onChange={(e) => setContactNo(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stu-blood">Blood Group</Label>
              <Input
                id="stu-blood"
                maxLength={10}
                placeholder="e.g. O+, A-, B+"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving...
                </>
              ) : (
                "Save Details"
              )}
            </Button>
          </form>
        </div>
      </div>

      <div className="col-span-1 md:col-span-2 space-y-6">
        <div className="bg-white dark:bg-slate-950 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#E8AD31]" />
            My Active Courses
          </h3>
          {!enrollments || enrollments.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400">
                You haven&apos;t enrolled in any courses yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {enrollments.map((enrollment: any, index: number) => (
                <button
                  key={enrollment.id || index}
                  onClick={(e) => {
                    e.preventDefault();
                    const cId = enrollment.course?.id || enrollment.courseId;
                    setLoadingCourseId(cId || index.toString());
                    router.push(
                      cId
                        ? `/dashboard/my-courses?courseId=${cId}`
                        : `/dashboard/my-courses`,
                    );
                  }}
                  disabled={loadingCourseId !== null}
                  className="w-full text-left p-4 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-[#6A8D52] dark:hover:border-[#6A8D52] transition-colors group cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <h4 className="font-semibold text-slate-900 dark:text-white mb-1 group-hover:text-[#6A8D52] transition-colors line-clamp-1">
                    {enrollment.course?.title}
                  </h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">
                    {enrollment.course?.description}
                  </p>
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[#6A8D52] bg-[#6A8D52]/10 px-2 py-1 rounded">
                      Active
                    </span>
                    <span className="text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors flex items-center gap-1">
                      {loadingCourseId ===
                      (enrollment.course?.id ||
                        enrollment.courseId ||
                        index.toString()) ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-[#6A8D52]" />{" "}
                          Opening...
                        </>
                      ) : (
                        <>Open materials →</>
                      )}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TeacherProfile({
  data,
  onAvatarUpdated,
}: {
  data: any;
  onAvatarUpdated: () => void;
}) {
  const { user, courses } = data;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="col-span-1 bg-white dark:bg-slate-950 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 h-fit">
        <ProfileAvatar
          user={user}
          borderClass="border-2 border-[#E8AD31] group-hover:border-[#6A8D52]"
          roleBadgeClass="bg-[#E8AD31]/10 text-[#E8AD31]"
          onUploaded={onAvatarUpdated}
        />
      </div>

      <div className="col-span-1 md:col-span-2 space-y-6">
        <div className="bg-white dark:bg-slate-950 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <Presentation className="w-5 h-5 text-[#6A8D52]" />
            My Classrooms
          </h3>
          {!courses || courses.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400">
                You haven&apos;t been assigned any courses yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {courses.map((course: any, index: number) => (
                <Link
                  key={course.id || index}
                  href={`/teacher/dashboard/classes/${course.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-[#6A8D52] transition-colors"
                >
                  <div className="mb-3 sm:mb-0">
                    <h4 className="font-semibold text-slate-900 dark:text-white">
                      {course.title}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-1 max-w-md">
                      {course.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-950 px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-800 shrink-0">
                    <Users className="w-4 h-4 text-[#6A8D52]" />
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      {course._count?.enrollments || 0} Active Students
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminProfile({
  data,
  onAvatarUpdated,
}: {
  data: any;
  onAvatarUpdated: () => void;
}) {
  const { user } = data;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="col-span-1 bg-white dark:bg-slate-950 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 h-fit">
        <ProfileAvatar
          user={user}
          borderClass="border-2 border-red-500 group-hover:border-[#6A8D52]"
          roleBadgeClass="bg-red-500/10 text-red-600"
          onUploaded={onAvatarUpdated}
        />
      </div>

      <div className="col-span-1 md:col-span-2 space-y-6">
        <div className="bg-white dark:bg-slate-950 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-center items-center h-full min-h-[250px]">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            System Administrator
          </h3>
          <p className="text-slate-500 dark:text-slate-400 text-center max-w-md">
            You have full elevated access to AiMS Nation. Use the sidebar to
            manage users, courses, financials, and hiring.
          </p>
        </div>
      </div>
    </div>
  );
}
