"use client";

import { useState, Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authClient, useSession } from "@/lib/authClient";
import { getDefaultDashboardRoute, sanitizeRedirectUrl } from "@/lib/authUtils";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle } from "lucide-react";
import Image from "next/image";
import { studentServices } from "@/services/student.services";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const rawRedirect =
    searchParams.get("callbackUrl") || searchParams.get("redirect");
  const redirectUrl = sanitizeRedirectUrl(rawRedirect, "/dashboard");

  const isRegisteringRef = useRef(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    contactNo: "",
    schoolGrade: "",
    address: "",
    dateOfBirth: "",
  });

  // Only auto-redirect if already logged in BEFORE submitting registration
  useEffect(() => {
    if (session?.user && !isRegisteringRef.current) {
      const role = (session.user as any)?.role;
      const destination = rawRedirect
        ? sanitizeRedirectUrl(rawRedirect, getDefaultDashboardRoute(role))
        : getDefaultDashboardRoute(role);
      router.replace(destination);
    }
  }, [session, router, rawRedirect]);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setIsLoading(false);
        setIsGoogleLoading(false);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const trimmedGrade = formData.schoolGrade.trim();
    const trimmedContact = formData.contactNo.trim();
    const trimmedAddress = formData.address.trim();

    if (!trimmedGrade || trimmedGrade.length > 50) {
      setError("School grade is required (1 to 50 characters).");
      return;
    }
    if (trimmedContact.length > 15) {
      setError("Contact number cannot exceed 15 characters.");
      return;
    }
    if (trimmedAddress.length > 300) {
      setError("Address cannot exceed 300 characters.");
      return;
    }

    isRegisteringRef.current = true;
    setIsLoading(true);
    setError("");

    try {
      // 1. better-auth signs up the user (role is locked server-side to STUDENT)
      const { error: signUpError } = await authClient.signUp.email({
        email: formData.email.trim(),
        password: formData.password,
        name: formData.name.trim(),
      });

      if (signUpError) {
        setError(signUpError.message || "Failed to create account.");
        isRegisteringRef.current = false;
        setIsLoading(false);
        return;
      }

      // 2. Complete student onboarding via POST /api/v1/profiles/setup-student (M4)
      try {
        await studentServices.createStudentProfile({
          schoolGrade: trimmedGrade,
          contactNo: trimmedContact || undefined,
          address: trimmedAddress || undefined,
          dateOfBirth: formData.dateOfBirth
            ? new Date(formData.dateOfBirth).toISOString()
            : undefined,
        });
      } catch (profileError) {
        // Account is created; log warning and let post-login onboarding gate prompt if needed
        console.error(
          "Student onboarding setup failed:",
          getApiErrorMessage(profileError),
        );
      }

      window.location.href = redirectUrl;
    } catch (err) {
      console.error("Registration error:", err);
      setError(getApiErrorMessage(err, "Something went wrong. Please try again."));
      isRegisteringRef.current = false;
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (isGoogleLoading || isLoading) return;
    setIsGoogleLoading(true);
    setError("");

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}${redirectUrl}`,
      });

      if (result?.error) {
        setError(
          result.error.message ||
            "Google sign-up is currently unavailable. Please register with email.",
        );
        setIsGoogleLoading(false);
      }
    } catch (err) {
      console.error("Google signup failed:", err);
      setError(
        "Google sign-up is currently unavailable. Please register with email.",
      );
      setIsGoogleLoading(false);
    }
  };

  return (
    <Card className="w-full border-none shadow-none sm:border sm:shadow-sm mt-18">
      <CardHeader className="space-y-1 text-center pb-6">
        <div className="flex justify-center mb-[-5px]">
          <Link href="/">
            <Image
              src="/logo2.png"
              alt="Logo"
              width={80}
              height={80}
              className="h-20 w-auto object-contain"
            />
          </Link>
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight text-primary mb-2">
          Join AiMS Nation
        </CardTitle>
        <CardDescription className="text-slate-500">
          Create your free student account to enroll in courses.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {error && (
          <div className="mb-4 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          onClick={handleGoogleSignUp}
          disabled={isLoading || isGoogleLoading}
          className="w-full mb-6 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
        >
          {isGoogleLoading ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-slate-500" />
          ) : (
            <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
          )}
          Sign up with Google
        </Button>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200 dark:border-slate-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white dark:bg-slate-950 px-2 text-slate-500">
              Or register with email
            </span>
          </div>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">
              Full Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="e.g. Ayesha Rahman"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
              autoComplete="name"
              className="focus-visible:ring-primary"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">
              Email Address <span className="text-red-500">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              required
              autoComplete="email"
              className="focus-visible:ring-primary"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">
              Password <span className="text-red-500">*</span>
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="At least 8 characters"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required
              minLength={8}
              autoComplete="new-password"
              className="focus-visible:ring-primary"
            />
          </div>

          <hr className="my-4 border-slate-100" />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="schoolGrade">
                School Grade <span className="text-red-500">*</span>
              </Label>
              <Input
                id="schoolGrade"
                type="text"
                placeholder="e.g. Class 8"
                required
                maxLength={50}
                value={formData.schoolGrade}
                onChange={(e) =>
                  setFormData({ ...formData, schoolGrade: e.target.value })
                }
                className="focus-visible:ring-primary"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Date of Birth</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) =>
                  setFormData({ ...formData, dateOfBirth: e.target.value })
                }
                className="focus-visible:ring-primary text-slate-600"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contactNo">Contact Number</Label>
            <Input
              id="contactNo"
              type="tel"
              maxLength={15}
              placeholder="e.g. 01711..."
              value={formData.contactNo}
              onChange={(e) =>
                setFormData({ ...formData, contactNo: e.target.value })
              }
              className="focus-visible:ring-primary"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address (Optional)</Label>
            <Input
              id="address"
              type="text"
              maxLength={300}
              placeholder="e.g. Banani, Dhaka"
              value={formData.address}
              onChange={(e) =>
                setFormData({ ...formData, address: e.target.value })
              }
              className="focus-visible:ring-primary"
            />
          </div>

          <Button
            type="submit"
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-6 text-md mt-4"
            disabled={isLoading || isGoogleLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Creating
                Account...
              </>
            ) : (
              "Sign Up"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex justify-center border-t pt-6">
        <p className="text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(redirectUrl)}`}
            className="font-semibold text-secondary hover:text-secondary/80 transition-colors"
          >
            Sign In
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 py-12">
      <div className="w-full max-w-md">
        <Suspense
          fallback={
            <div className="flex justify-center">
              <Loader2 className="animate-spin text-primary" />
            </div>
          }
        >
          <RegisterForm />
        </Suspense>
      </div>
    </div>
  );
}
