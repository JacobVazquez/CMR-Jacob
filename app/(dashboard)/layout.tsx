import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomNav } from "@/components/layout/BottomNav";
import { TopBar } from "@/components/layout/TopBar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const rol = (session.user as any).rol ?? "VENDEDOR";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar userName={session.user.name ?? undefined} userRol={rol} />
      <div className="md:ml-64 flex flex-col min-h-screen">
        <TopBar userName={session.user.name ?? undefined} />
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
