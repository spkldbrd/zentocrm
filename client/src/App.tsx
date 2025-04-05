import { Switch, Route } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";
import ContactsPage from "@/pages/contacts-page";
import ContactDetailPage from "@/pages/contact-detail-page";
import SegmentsPage from "@/pages/segments-page";
import UsersPage from "@/pages/users-page";
import LandingPage from "@/pages/landing-page";
import Dashboard from "@/pages/dashboard";
import { ProtectedRoute } from "./lib/protected-route";
import { AuthProvider } from "./hooks/use-auth";
import { queryClient } from "./lib/queryClient";

function Router() {
  return (
    <Switch>
      {/* Public Routes */}
      <Route path="/" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />
      
      {/* Protected Dashboard Routes */}
      <ProtectedRoute path="/dashboard" component={() => (
        <Dashboard>
          <ContactsPage />
        </Dashboard>
      )} />
      
      <ProtectedRoute path="/contacts/:id" component={() => (
        <Dashboard>
          <ContactDetailPage />
        </Dashboard>
      )} />
      
      <ProtectedRoute path="/segments" component={() => (
        <Dashboard>
          <SegmentsPage />
        </Dashboard>
      )} />
      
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
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
