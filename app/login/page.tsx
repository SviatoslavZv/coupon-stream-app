import LoginForm from "@/components/admin/LoginForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-sm flex-col justify-center px-4">
      <AdminPageHeader title="Admin Login" />
      <LoginForm />
    </div>
  );
}
