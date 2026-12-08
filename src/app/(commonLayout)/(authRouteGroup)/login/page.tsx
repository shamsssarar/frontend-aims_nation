"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn, useSession } from "@/lib/authClient";
import { getDefaultDashboardRoute, sanitizeRedirectUrl } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

const DEMO_LOGIN_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN !== "false";

const DEMO_ACCOUNTS = {
  ADMIN: {
    email:
      process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL || "aimsnation@gmail.com",
    password:
      process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD || "YourStrongPassword123!",
  },
  TEACHER: {
    email:
      process.env.NEXT_PUBLIC_DEMO_TEACHER_EMAIL || "shamssarar27@gmail.com",
    password:
      process.env.NEXT_PUBLIC_DEMO_TEACHER_PASSWORD || "AimsNation2026!",
  },
  STUDENT: {
    email: process.env.NEXT_PUBLIC_DEMO_STUDENT_EMAIL || "",
    password: process.env.NEXT_PUBLIC_DEMO_STUDENT_PASSWORD || "",
  },
} as const;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const rawRedirect =
    searchParams.get("callbackUrl") || searchParams.get("redirect");
  const reason = searchParams.get("reason");

  const reasonMessage =
    reason === "deactivated"
      ? "This account has been deactivated. Please contact an administrator."
      : reason === "session_expired"
        ? "Your session has expired. Please sign in again."
        : null;

  // Redirect already authenticated users to their safe target or role dashboard
  useEffect(() => {
    if (session?.user) {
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

  const fillDemoCredentials = (role: "ADMIN" | "TEACHER" | "STUDENT") => {
    const account = DEMO_ACCOUNTS[role];
    if (!account.email || !account.password) return;
    setError("");
    setEmail(account.email);
    setPassword(account.password);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError("");

    try {
      const { data, error: authError } = await signIn.email({
        email: email.trim(),
        password,
      });

      if (authError) {
        if (authError.status === 403) {
          setError(
            authError.message ||
              "This account has been deactivated. Please contact support.",
          );
        } else {
          setError(authError.message || "Invalid email or password.");
        }
        setIsLoading(false);
        return;
      }

      const role = (data?.user as any)?.role;
      const destination = rawRedirect
        ? sanitizeRedirectUrl(rawRedirect, getDefaultDashboardRoute(role))
        : getDefaultDashboardRoute(role);

      window.location.href = destination;
    } catch (err) {
      console.error("Login error:", err);
      setError("Unable to sign in right now. Please try again.");
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isGoogleLoading || isLoading) return;
    setIsGoogleLoading(true);
    setError("");

    try {
      const callbackPath = rawRedirect
        ? sanitizeRedirectUrl(rawRedirect, "/dashboard")
        : "/dashboard";
      const result = await signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}${callbackPath}`,
      });

      if (result?.error) {
        setError(
          result.error.message ||
            "Google sign-in is currently unavailable. Please use email and password.",
        );
        setIsGoogleLoading(false);
      }
    } catch (err) {
      console.error("Google login failed:", err);
      setError(
        "Google sign-in is currently unavailable. Please try email and password.",
      );
      setIsGoogleLoading(false);
    }
  };

  const registerHref = rawRedirect
    ? `/register?callbackUrl=${encodeURIComponent(sanitizeRedirectUrl(rawRedirect))}`
    : "/register";

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4 pt-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card className="border-t-4 border-t-primary shadow-lg">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-3xl font-bold tracking-tight text-primary">
              AIMS Nation
            </CardTitle>
            <CardDescription>
              Enter your credentials to access your portal
            </CardDescription>
          </CardHeader>
          <CardContent>
            {DEMO_LOGIN_ENABLED && (
              <>
                <div className="grid grid-cols-2 gap-2 mb-5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLoading || isGoogleLoading}
                    className="w-full text-xs text-primary hover:bg-primary/5 hover:text-primary border-primary/20"
                    onClick={() => fillDemoCredentials("ADMIN")}
                  >
                    Demo Admin
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLoading || isGoogleLoading}
                    className="w-full text-xs text-secondary hover:bg-secondary/5 hover:text-secondary border-secondary/20"
                    onClick={() => fillDemoCredentials("TEACHER")}
                  >
                    Demo Teacher
                  </Button>
                  {DEMO_ACCOUNTS.STUDENT.email &&
                    DEMO_ACCOUNTS.STUDENT.password && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isLoading || isGoogleLoading}
                        className="col-span-2 w-full text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 border-slate-200"
                        onClick={() => fillDemoCredentials("STUDENT")}
                      >
                        Demo Student
                      </Button>
                    )}
                </div>

                <div className="relative mb-5">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white dark:bg-slate-950 px-2 text-slate-500">
                      Or login manually
                    </span>
                  </div>
                </div>
              </>
            )}

            {reasonMessage && !error && (
              <div className="mb-4 p-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{reasonMessage}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="focus-visible:ring-secondary"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="pr-10 focus-visible:ring-secondary"
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-primary transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 transition-all"
                disabled={isLoading || isGoogleLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white dark:bg-slate-950 px-2 text-slate-500">
                  Or continue with
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={isLoading || isGoogleLoading}
              className="w-full border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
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
              Sign in with Google
            </Button>
          </CardContent>
          <CardFooter className="flex justify-center">
            <div className="text-sm text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                href={registerHref}
                className="text-secondary font-semibold hover:underline"
              >
                Sign up
              </Link>
            </div>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-muted/30">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
