import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { UserRole } from "@prisma/client";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user || user.role !== UserRole.OWNER) {
    redirect("/auth/signin");
  }
  return <>{children}</>;
}
