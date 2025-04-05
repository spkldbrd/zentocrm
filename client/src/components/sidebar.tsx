import { cn } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import {
  LogOut,
  Users,
  Filter,
  BookUser,
  Menu,
  X,
} from "lucide-react";

interface SidebarProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export default function Sidebar({ open, setOpen }: SidebarProps) {
  const [location] = useLocation();
  const { user, logoutMutation } = useAuth();

  const isActive = (path: string) => {
    return location === path;
  };

  const closeMenu = () => {
    setOpen(false);
  };

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <>
      {/* Mobile sidebar backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 md:hidden"
          onClick={closeMenu}
        ></div>
      )}

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-gray-800 transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:z-auto",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Sidebar header with logo */}
          <div className="flex items-center justify-between h-16 flex-shrink-0 px-4 bg-gradient-to-br from-indigo-800 to-purple-900">
            <div className="flex items-center">
              <img src="/zento-logo.svg" alt="ZENTO" className="h-8 w-8 bg-white/10 backdrop-blur-sm rounded-lg p-1" />
              <h1 className="text-white font-semibold text-lg ml-2">ZENTO</h1>
            </div>
            <button
              className="md:hidden text-gray-400 hover:text-white"
              onClick={closeMenu}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Navigation links */}
          <ScrollArea className="flex-1 py-4">
            <nav className="px-2 space-y-1">
              <Link 
                href="/dashboard"
                className={cn(
                  "group flex items-center px-2 py-2 text-sm font-medium rounded-md",
                  isActive("/dashboard")
                    ? "bg-gray-900 text-white"
                    : "text-gray-300 hover:bg-gray-700 hover:text-white"
                )}
                onClick={closeMenu}
              >
                <BookUser
                  className={cn(
                    "mr-3 h-5 w-5",
                    isActive("/dashboard") ? "text-white" : "text-gray-400 group-hover:text-gray-300"
                  )}
                />
                Contacts
              </Link>
              <Link 
                href="/segments"
                className={cn(
                  "group flex items-center px-2 py-2 text-sm font-medium rounded-md",
                  isActive("/segments")
                    ? "bg-gray-900 text-white"
                    : "text-gray-300 hover:bg-gray-700 hover:text-white"
                )}
                onClick={closeMenu}
              >
                <Filter
                  className={cn(
                    "mr-3 h-5 w-5",
                    isActive("/segments") ? "text-white" : "text-gray-400 group-hover:text-gray-300"
                  )}
                />
                Segments
              </Link>
              {user?.role === "administrator" && (
                <Link 
                  href="/users"
                  className={cn(
                    "group flex items-center px-2 py-2 text-sm font-medium rounded-md",
                    isActive("/users")
                      ? "bg-gray-900 text-white"
                      : "text-gray-300 hover:bg-gray-700 hover:text-white"
                  )}
                  onClick={closeMenu}
                >
                  <Users
                    className={cn(
                      "mr-3 h-5 w-5",
                      isActive("/users") ? "text-white" : "text-gray-400 group-hover:text-gray-300"
                    )}
                  />
                  User Management
                </Link>
              )}
              
              <Link 
                href="/"
                className={cn(
                  "group flex items-center px-2 py-2 text-sm font-medium rounded-md",
                  "text-gray-300 hover:bg-gray-700 hover:text-white"
                )}
                onClick={closeMenu}
              >
                <svg
                  className="mr-3 h-5 w-5 text-gray-400 group-hover:text-gray-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                Visit Website
              </Link>
            </nav>
          </ScrollArea>

          {/* User profile */}
          <div className="flex-shrink-0 flex border-t border-gray-700 p-4">
            <div className="flex-shrink-0 w-full group block">
              <div className="flex items-center">
                <Avatar className="h-9 w-9 bg-gray-700">
                  <AvatarFallback className="text-white">
                    {getInitials(user?.name || "User")}
                  </AvatarFallback>
                </Avatar>
                <div className="ml-3">
                  <p className="text-sm font-medium text-white">{user?.name}</p>
                  <p className="text-xs font-medium text-gray-300">{user?.email}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Logout button */}
          <div className="p-4 border-t border-gray-700">
            <Button
              variant="ghost"
              className="w-full flex items-center px-2 py-2 text-sm text-red-300 rounded-md hover:bg-gray-700"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
            >
              <LogOut className="mr-2 h-5 w-5" />
              {logoutMutation.isPending ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
