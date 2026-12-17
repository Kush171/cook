import ForgotPasswordForm from "@/components/ForgotPasswordForm";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <Link href="/login" className="text-[12px] font-semibold text-moss">← На страницу входа</Link>
      <ForgotPasswordForm />
    </div>
  );
}
