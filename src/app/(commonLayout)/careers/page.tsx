"use client";

import { useState } from "react";
import { careerService } from "@/services/career.services";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  CheckCircle2,
  Heart,
  LinkIcon,
  AlertCircle,
} from "lucide-react";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import Link from "next/link";
import { Hero } from "@/components/careers/Hero";
import { Culture } from "@/components/careers/Culture";
import { Process } from "@/components/careers/Process";

export default function CareersPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    specialty: "",
    experience: "",
    resumeLink: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    const resumeUrl = formData.resumeLink.trim();
    if (!/^https?:\/\/.+/i.test(resumeUrl)) {
      setError("Resume link must be a valid http:// or https:// URL.");
      return;
    }
    if (!formData.specialty) {
      setError("Please select your primary subject / specialty.");
      return;
    }

    setIsSubmitting(true);

    try {
      await careerService.submitApplication({
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        resumeLink: resumeUrl,
        experience: formData.experience.trim(),
        message: formData.message.trim() || undefined,
      });
      setIsSuccess(true);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Could not submit your application. Please check your details and try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // SUCCESS STATE
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6 animate-in fade-in zoom-in duration-500">
          <div className="mx-auto w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="h-12 w-12" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">
            Application Received!
          </h1>
          <p className="text-slate-600 text-lg">
            Thank you for applying to AiMS Nation, {formData.name.split(" ")[0]}
            ! Our administration team will review your profile and reach out
            shortly.
          </p>
          <Button asChild className="mt-8 bg-primary hover:bg-primary/90">
            <Link href="/">Return to Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  // DEFAULT FORM STATE
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Hero />
      <Culture />
      <Process />
      <section
        id="application-form"
        className="py-24 px-4 sm:px-6 lg:px-8 relative bg-white dark:bg-slate-900"
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-[500px] bg-[#6A8D52]/5 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="max-w-3xl mx-auto relative">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Ready to make an impact?
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Submit your application below and our team will be in touch within
              48 hours.
            </p>
          </div>
          {/* LEFT COLUMN: Copy & Benefits */}

          {/* RIGHT COLUMN: The Application Form */}
          <Card className="border-t-4 border-t-primary shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Teacher Application</CardTitle>
              <CardDescription>
                Fill out the form below and our Admin team will review your
                profile.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      Full Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="name"
                      required
                      placeholder="e.g. Clark Kent"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">
                      Phone Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="phone"
                      required
                      placeholder="+880 1..."
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">
                    Email Address <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    placeholder="clark@example.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="resumeLink">
                    Resume / Portfolio Link{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <LinkIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="resumeLink"
                      type="url"
                      required
                      placeholder="https://linkedin.com/in/..."
                      className="pl-8"
                      value={formData.resumeLink}
                      onChange={(e) =>
                        setFormData({ ...formData, resumeLink: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>
                    Primary Subject / Specialty{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    required
                    value={formData.specialty}
                    onValueChange={(val) =>
                      setFormData({ ...formData, specialty: val })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select your area of expertise" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ROBOTICS">Robotics & Tech</SelectItem>
                      <SelectItem value="ART">Art & Design</SelectItem>
                      <SelectItem value="CULINARY">Culinary Arts</SelectItem>
                      <SelectItem value="ACADEMICS">
                        General Academics
                      </SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="experience">
                    Experience & Bio <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    id="experience"
                    required
                    className="min-h-[120px]"
                    placeholder="Tell us about your teaching experience, background, and why you want to join AiMS Nation..."
                    value={formData.experience}
                    onChange={(e) =>
                      setFormData({ ...formData, experience: e.target.value })
                    }
                  />
                </div>
                {/* 👉 3. Added Message / Cover Letter Textarea */}
                <div className="space-y-2">
                  <Label htmlFor="message">
                    Cover Letter / Message{" "}
                    <span className="text-muted-foreground font-normal">
                      (Optional)
                    </span>
                  </Label>
                  <Textarea
                    id="message"
                    className="min-h-[80px]"
                    placeholder="Why do you want to join AiMS Nation? Any specific courses you'd like to teach?"
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                      Submitting...
                    </>
                  ) : (
                    "Submit Application"
                  )}
                </Button>
                <p className="text-xs text-center text-muted-foreground mt-4 flex items-center justify-center">
                  <Heart className="h-3 w-3 mr-1" /> Join our growing community
                  of educators.
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
