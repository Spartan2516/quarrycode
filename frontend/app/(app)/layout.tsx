"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNavbar, AppNavbarSkeleton } from "@/components/app-shell/navbar";
import { api, type User } from "@/lib/api-client";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;

    api
      .me()
      .then((current) => {
        if (!cancelled) setUser(current);
      })
      .catch(() => {
        // Any failure (401, network error, upstream 5xx) means we can't
        // confirm the session — treat it as unauthenticated.
        if (!cancelled) router.replace("/");
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (checking || !user) {
    return (
      <div className="flex min-h-screen flex-col">
        <AppNavbarSkeleton />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AppNavbar user={user} />
      <main className="flex-1">{children}</main>
    </div>
  );
}
