import Link from "next/link";
import { XCircle } from "lucide-react";

export default function PaymentCancelPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950 p-4 pt-24">
      <div className="max-w-md w-full p-8 bg-white dark:bg-slate-900 rounded-xl shadow-md border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <div className="mx-auto w-14 h-14 bg-amber-100 dark:bg-amber-950/50 rounded-full flex items-center justify-center">
          <XCircle className="h-8 w-8 text-amber-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Payment Cancelled
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm">
          You cancelled the checkout before completing payment. No charge was
          made, and you can retry enrollment at any time.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            href="/courses"
            className="px-5 py-2.5 bg-[#6A8D52] text-white font-semibold rounded-md hover:bg-[#587843] transition text-sm"
          >
            Back to Courses
          </Link>
          <Link
            href="/dashboard"
            className="px-5 py-2.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition text-sm"
          >
            My Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
