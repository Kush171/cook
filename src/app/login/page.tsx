import AuthForm from "@/components/AuthForm";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <Link href="/" className="text-[12px] font-semibold text-moss">← На главную</Link>
      <AuthForm mode="login" />
    </div>
  );
}
