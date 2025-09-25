import Sidebar from "./Sidebar";
import { ReactNode } from "react";

export default function AppShell({ children, role }: { children: ReactNode; role: string }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar role={role} />
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-4 md:p-8 bg-muted">{children}</main>
      </div>
    </div>
  );
}
