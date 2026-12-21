import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { getBaseUrl, getToken } from "@/lib/api";

// The session token lives in the browser, so everything behind sign-in renders there only.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: () => {
    if (!getToken()) throw redirect({ to: "/login" });
  },
  component: Gate,
});

function Gate() {
  const { status, reload, logout } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (status === "guest") void navigate({ to: "/login" });
  }, [status, navigate]);

  if (status === "authed") {
    return (
      <AppShell>
        <Outlet />
      </AppShell>
    );
  }
  if (status === "error") {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="max-w-sm space-y-3">
          <h1 className="text-2xl font-extrabold">Can't reach the server</h1>
          <p className="text-sm text-muted-foreground">
            FitTrack couldn't connect to {getBaseUrl()}. Check that your API is running, then try again.
          </p>
          <div className="flex justify-center gap-2">
            <Button onClick={reload}>Try again</Button>
            <Button variant="outline" onClick={logout}>
              Log out
            </Button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}
