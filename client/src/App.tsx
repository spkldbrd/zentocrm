import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";
import ContactsPage from "@/pages/contacts-page";
import SegmentsPage from "@/pages/segments-page";
import UsersPage from "@/pages/users-page";
import Dashboard from "@/pages/dashboard";
import { ProtectedRoute } from "./lib/protected-route";
import { AuthProvider } from "./hooks/use-auth";

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      
      {/* Main route for dashboard */}
      <ProtectedRoute path="/" component={() => (
        <Dashboard>
          <ContactsPage />
        </Dashboard>
      )} />
      
      {/* Segment route */}
      <ProtectedRoute path="/segments" component={() => (
        <Dashboard>
          <SegmentsPage />
        </Dashboard>
      )} />
      
      {/* Users route */}
      <ProtectedRoute path="/users" component={() => (
        <Dashboard>
          <UsersPage />
        </Dashboard>
      )} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router />
      <Toaster />
    </AuthProvider>
  );
}

export default App;
