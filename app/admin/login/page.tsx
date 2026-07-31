import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) {
    redirect("/admin");
  }

  return (
    <main className="shell flex min-h-app items-center justify-center py-12 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-md rounded-[1.75rem] bg-shell p-6 ring-1 ring-brown/15 sm:rounded-[2rem] sm:p-8 md:p-10">
        <p className="eyebrow text-cappuccino">Body&amp;Fit</p>
        <h1 className="mt-4 font-display text-3xl text-ink">Admin</h1>
        <p className="mt-2 text-sm text-muted">
          Acesso restrito às métricas e ao controle do formulário.
        </p>
        <div className="mt-8">
          <AdminLoginForm />
        </div>
      </div>
    </main>
  );
}
