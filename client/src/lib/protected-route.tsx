import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Redirect, Route, RouteProps } from "wouter";
import { ReactNode } from "react";

interface ProtectedRouteProps extends Omit<RouteProps, "component"> {
  component: React.ComponentType;
  children?: ReactNode;
}

export function ProtectedRoute({
  path,
  component: Component,
  children,
  ...rest
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  
  console.log("ProtectedRoute:", { path, isLoading, user: user ? "authenticated" : "not authenticated" });

  if (isLoading) {
    console.log("Auth is loading, showing loading screen");
    return (
      <Route path={path}>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Route>
    );
  }

  if (!user) {
    console.log("User not authenticated, redirecting to /auth");
    return (
      <Route path={path}>
        <Redirect to="/auth" />
      </Route>
    );
  }

  console.log("User authenticated, rendering protected component");
  return (
    <Route path={path} {...rest}>
      <Component />
      {children}
    </Route>
  );
}
