import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Menu, Search } from "lucide-react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";

interface HeaderProps {
  toggleSidebar: () => void;
}

export default function Header({ toggleSidebar }: HeaderProps) {
  const [location] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const isContactsPage = location === "/" || location === "/contacts";

  // Handle search query with debounce
  const searchMutation = useMutation({
    mutationFn: async (query: string) => {
      // We're not actually making a POST request here, just using the mutation for its state management
      return Promise.resolve(query);
    },
    onSuccess: (query) => {
      // Update the contacts query with the search parameter
      queryClient.invalidateQueries({ 
        queryKey: ["/api/contacts", query],
      });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (isContactsPage) {
      searchMutation.mutate(searchQuery);
    }
  };

  let pageTitle = "Dashboard";
  if (location === "/" || location === "/contacts") pageTitle = "Contacts";
  else if (location === "/segments") pageTitle = "Segments";
  else if (location === "/users") pageTitle = "User Management";

  return (
    <div className="relative z-10 flex-shrink-0 flex h-16 bg-white shadow">
      <button
        type="button"
        className="md:hidden px-4 border-r border-gray-200 text-gray-500 focus:outline-none focus:bg-gray-100 focus:text-gray-600"
        onClick={toggleSidebar}
      >
        <span className="sr-only">Open sidebar</span>
        <Menu className="h-6 w-6" aria-hidden="true" />
      </button>
      
      <div className="flex-1 px-4 flex justify-between">
        <div className="flex-1 flex items-center">
          <div className="hidden sm:flex items-center">
            <img src="/zento-logo.svg" alt="ZENTO" className="h-8 mr-3" />
            <h1 className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 text-transparent bg-clip-text">
              {pageTitle}
            </h1>
          </div>
          
          {isContactsPage && (
            <form onSubmit={handleSearch} className="w-full max-w-lg ml-0 sm:ml-6">
              <div className="relative w-full text-gray-400 focus-within:text-gray-600">
                <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 ml-3" aria-hidden="true" />
                </div>
                <Input
                  id="search"
                  placeholder="Search contacts..."
                  className="block w-full h-full pl-10 border-gray-300 focus:ring-primary focus:border-primary"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchMutation.isPending && (
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                    <Loader2 className="h-5 w-5 animate-spin text-gray-400" aria-hidden="true" />
                  </div>
                )}
              </div>
            </form>
          )}
        </div>
        
        {/* Additional header content can go here */}
        <div className="ml-4 flex items-center md:ml-6">
          {/* 
            You can add notifications, user dropdown, etc. here if needed
            For now, keeping it simple
          */}
        </div>
      </div>
    </div>
  );
}
