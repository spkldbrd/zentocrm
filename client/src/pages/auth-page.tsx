import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useState } from "react";
import { loginSchema, passwordResetRequestSchema, registerUserSchema } from "@shared/schema";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export default function AuthPage() {
  const { user, loginMutation, registerMutation, resetPasswordRequestMutation } = useAuth();
  const [location, navigate] = useLocation();
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);

  console.log("AuthPage: Current user state:", { 
    user: user ? "authenticated" : "not authenticated", 
    location 
  });

  // Redirect if already logged in
  if (user) {
    console.log("User already authenticated, redirecting to /dashboard");
    navigate("/dashboard");
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl">
        {/* Hero section */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 to-purple-700 rounded-l-lg p-12 flex-col justify-between">
          <div>
            <img src="/zento-logo.svg" alt="ZENTO CRM" className="h-14 mb-6 bg-white/10 backdrop-blur-sm rounded-lg p-2" />
            <h1 className="text-4xl font-extrabold text-white mb-6">Modern CRM for Growing Businesses</h1>
            <p className="text-white/90 text-lg mb-8">
              ZENTO helps you manage contacts and grow with powerful filtering and segmentation
            </p>
            <div className="space-y-4">
              <div className="flex items-start">
                <div className="flex-shrink-0 h-6 w-6 text-white/80 mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-white/80">Manage all your contacts in one place</p>
              </div>
              <div className="flex items-start">
                <div className="flex-shrink-0 h-6 w-6 text-white/80 mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-white/80">Filter and segment based on area codes</p>
              </div>
              <div className="flex items-start">
                <div className="flex-shrink-0 h-6 w-6 text-white/80 mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-white/80">Track last activity dates and stay organized</p>
              </div>
            </div>
          </div>
          <div className="text-white/70 text-sm">
            © {new Date().getFullYear()} ZENTO CRM. All rights reserved. $199/month for 10 users.
          </div>
        </div>

        {/* Auth forms */}
        <div className="w-full lg:w-1/2 bg-white p-8 rounded-lg lg:rounded-l-none lg:rounded-r-lg shadow">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <LoginForm 
                isPending={loginMutation.isPending} 
                onSubmit={values => {
                  console.log("Login form submitted with values:", values);
                  loginMutation.mutate(values, {
                    onSuccess: (user) => {
                      console.log("Login mutation onSuccess callback triggered", user);
                    },
                    onError: (error) => {
                      console.error("Login mutation onError callback triggered", error);
                    }
                  });
                }}
                onForgotPassword={() => setForgotPasswordOpen(true)}
              />
            </TabsContent>
            
            <TabsContent value="register">
              <RegisterForm 
                isPending={registerMutation.isPending} 
                onSubmit={values => {
                  console.log("Register form submitted with values:", values);
                  registerMutation.mutate(values, {
                    onSuccess: (user) => {
                      console.log("Register mutation onSuccess callback triggered", user);
                    },
                    onError: (error) => {
                      console.error("Register mutation onError callback triggered", error);
                    }
                  });
                }}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      <Dialog open={forgotPasswordOpen} onOpenChange={setForgotPasswordOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Enter your email address and we'll send you a link to reset your password.
            </DialogDescription>
          </DialogHeader>
          <ForgotPasswordForm 
            isPending={resetPasswordRequestMutation.isPending}
            onSubmit={(values) => {
              resetPasswordRequestMutation.mutate(values, {
                onSuccess: () => {
                  setTimeout(() => setForgotPasswordOpen(false), 2000);
                }
              });
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LoginForm({ 
  isPending, 
  onSubmit, 
  onForgotPassword 
}: { 
  isPending: boolean; 
  onSubmit: (values: z.infer<typeof loginSchema>) => void;
  onForgotPassword: () => void;
}) {
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Sign in to your ZENTO account</CardTitle>
        <CardDescription>Enter your username and password to access your dashboard</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your username" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex items-center justify-between mt-2">
              <Button
                type="button"
                variant="link"
                className="px-0 text-sm"
                onClick={onForgotPassword}
              >
                Forgot password?
              </Button>
            </div>
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function RegisterForm({ 
  isPending, 
  onSubmit 
}: { 
  isPending: boolean; 
  onSubmit: (values: z.infer<typeof registerUserSchema>) => void 
}) {
  const form = useForm<z.infer<typeof registerUserSchema>>({
    resolver: zodResolver(registerUserSchema),
    defaultValues: {
      name: "",
      email: "",
      username: "",
      password: "",
      confirmPassword: "",
      role: "user",
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Create your ZENTO account</CardTitle>
        <CardDescription>Start your 14-day free trial - no credit card required</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="your.email@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input placeholder="Choose a username" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Creating account..." : "Create account"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function ForgotPasswordForm({ 
  isPending, 
  onSubmit 
}: { 
  isPending: boolean; 
  onSubmit: (values: z.infer<typeof passwordResetRequestSchema>) => void 
}) {
  const form = useForm<z.infer<typeof passwordResetRequestSchema>>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: {
      email: "",
    },
  });

  const isSubmitSuccessful = form.formState.isSubmitSuccessful;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {isSubmitSuccessful && (
          <Alert className="bg-green-50 border-green-200">
            <AlertCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700">
              If your email exists in our system, you will receive a password reset link.
            </AlertDescription>
          </Alert>
        )}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="your.email@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter className="mt-4">
          <Button type="submit" disabled={isPending || isSubmitSuccessful}>
            {isPending ? "Sending..." : "Send Reset Link"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
