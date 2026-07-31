import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import AdminCheckinClient from "@/components/admin/AdminCheckinClient";

export default async function AdminCheckinPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  return (
    <main className="min-h-svh bg-sand">
      <AdminCheckinClient />
    </main>
  );
}
