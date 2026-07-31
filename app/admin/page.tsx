import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getAdminStats } from "@/lib/admin-stats";
import AdminDashboard from "@/components/admin/AdminDashboard";

export default async function AdminPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  let initial;
  try {
    initial = await getAdminStats();
  } catch (error) {
    console.error("[admin]", error);
    initial = null;
  }

  return (
    <main className="shell pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] md:py-14">
      <AdminDashboard initial={initial} />
    </main>
  );
}
