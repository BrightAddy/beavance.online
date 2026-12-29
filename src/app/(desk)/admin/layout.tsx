import { AdminGate } from "@/components/desk/admin";

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminGate>{children}</AdminGate>;
}
