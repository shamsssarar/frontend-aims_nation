"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/authClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error",
  );
  const [message, setMessage] = useState(
    token
      ? "Verifying your email address..."
      : "No verification token was provided in this link.",
  );

  useEffect(() => {
    if (!token) return;
    let isMounted = true;

    authClient
      .verifyEmail({ query: { token } })
      .then(({ error }) => {
        if (!isMounted) return;
        if (error) {
          setStatus("error");
          setMessage(
            error.message || "Verification link is invalid or has expired.",
          );
        } else {
          setStatus("success");
          setMessage("Your email address has been verified.");
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setStatus("error");
        setMessage("Unable to verify email right now. Please try again.");
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4 pt-24">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          {status === "loading" && (
            <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-2" />
          )}
          {status === "success" && (
            <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto mb-2" />
          )}
          {status === "error" && (
            <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-2" />
          )}
          <CardTitle>Email Verification</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent>
          {status !== "loading" && (
            <Button asChild className="w-full">
              <Link href="/login">Continue to Sign In</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
