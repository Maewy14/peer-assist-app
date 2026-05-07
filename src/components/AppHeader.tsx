import { ReactNode } from "react";
import { LogoutButton } from "./LogoutButton";

export function AppHeader({ title, subtitle, right, showLogout = true }: { title: string; subtitle?: string; right?: ReactNode; showLogout?: boolean }) {
  return (
    <header className="sticky top-0 z-30 bg-background/80 px-5 pb-3 pt-6 backdrop-blur-xl">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {right}
          {showLogout && <LogoutButton />}
        </div>
      </div>
    </header>
  );
}
