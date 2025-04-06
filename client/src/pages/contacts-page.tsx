import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Contact, contactSchema } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { extractAreaCode, formatDate, formatRelativeDate, formatPhoneNumber, getInitials } from "@/lib/utils";
import ContactForm from "@/components/contact-form";
import AdvancedFilter from "@/components/advanced-filter";
import { Loader2, Phone, Mail, Edit, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

export default function ContactsPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [openContactForm, setOpenContactForm] = useState(false);
  const [openAdvancedFilter, setOpenAdvancedFilter] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [selectedSegment, setSelectedSegment] = useState("all");

  // Fetch contacts
  const { data: contacts, isLoading, refetch } = useQuery<Contact[]>({
    queryKey: ["/api/contacts", searchQuery, sortBy, selectedSegment],
    queryFn: async ({ queryKey }) => {
      const [_, search, sort, segment] = queryKey;
      const params = new URLSearchParams();
      if (search) params.append("search", search as string);
      if (sort) params.append("sort", sort as string);
      // Only append areaCode if selectedSegment is not "all" and not empty
      if (segment && segment !== "all") params.append("areaCode", segment as string);

      const response = await fetch(`/api/contacts?${params.toString()}`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch contacts");
      }
      return response.json();
    },
  });

  // Fetch segments for dropdown
  const { data: segments = [] } = useQuery<any[]>({
    queryKey: ["/api/segments"],
  });

  // Delete contact mutation
  const deleteContactMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/contacts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "Contact deleted",
        description: "The contact has been successfully deleted.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete contact: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleAddContact = () => {
    setEditingContact(null);
    setOpenContactForm(true);
  };

  const handleEditContact = (contact: Contact) => {
    setEditingContact(contact);
    setOpenContactForm(true);
  };

  const handleContactFormSubmit = (isNew: boolean) => {
    setOpenContactForm(false);
    queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
    toast({
      title: isNew ? "Contact added" : "Contact updated",
      description: isNew
        ? "The contact has been successfully added."
        : "The contact has been successfully updated.",
    });
  };

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 text-transparent bg-clip-text">Contacts</h1>
          <Button onClick={handleAddContact}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mr-2"
            >
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            Add Contact
          </Button>
        </div>

        <div className="mt-4 bg-white shadow rounded-lg">
          <div className="p-4 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row justify-between space-y-3 sm:space-y-0 sm:space-x-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-2 sm:gap-4 items-center">
                {/* Sort Dropdown */}
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Sort by: Name</SelectItem>
                    <SelectItem value="email">Sort by: Email</SelectItem>
                    <SelectItem value="areaCode">Sort by: Area Code</SelectItem>
                    <SelectItem value="lastActivity">Sort by: Last Activity</SelectItem>
                  </SelectContent>
                </Select>

                {/* Segments Dropdown */}
                <Select 
                  value={selectedSegment} 
                  onValueChange={(value) => {
                    setSelectedSegment(value);
                    // Force a refetch when the segment changes
                    setTimeout(() => refetch(), 100);
                  }}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="All Contacts" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Contacts</SelectItem>
                    {segments?.map((segment: any) => (
                      <SelectItem key={segment.id} value={segment.areaCodes}>
                        {segment.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {/* Clear Filter Button - only visible when filters are applied */}
                {(selectedSegment !== "all" || searchQuery) && (
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setSelectedSegment("all");
                      setSearchQuery("");
                      setTimeout(() => refetch(), 100);
                    }}
                    size="sm"
                    className="ml-2"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="mr-2"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    Clear Filters
                  </Button>
                )}
              </div>

              <Button 
                variant="outline" 
                onClick={() => setOpenAdvancedFilter(true)}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mr-2"
                >
                  <line x1="4" y1="21" x2="4" y2="14" />
                  <line x1="4" y1="10" x2="4" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12" y2="3" />
                  <line x1="20" y1="21" x2="20" y2="16" />
                  <line x1="20" y1="12" x2="20" y2="3" />
                  <line x1="1" y1="14" x2="7" y2="14" />
                  <line x1="9" y1="8" x2="15" y2="8" />
                  <line x1="17" y1="16" x2="23" y2="16" />
                </svg>
                Advanced Filters
              </Button>
            </div>
          </div>

          {/* Contact List Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact Info</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Last Activity</TableHead>
                  <TableHead>Last Note</TableHead>
                  <TableHead>Area Code</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    </TableCell>
                  </TableRow>
                ) : contacts && contacts.length > 0 ? (
                  contacts.map((contact) => (
                    <TableRow key={contact.id}>
                      <TableCell>
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-500">
                              {getInitials(contact.name)}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div 
                              className="text-sm font-medium text-gray-900 cursor-pointer hover:text-primary"
                              onClick={() => setLocation(`/contacts/${contact.id}`)}
                            >
                              {contact.name}
                            </div>
                            <div className="text-sm text-gray-500">{contact.role || "—"}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">{formatPhoneNumber(contact.phone)}</div>
                        <div className="text-sm text-gray-500">{contact.email}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">{contact.company || "—"}</div>
                        <div className="text-sm text-gray-500">
                          {contact.contactType 
                            ? contact.contactType.charAt(0).toUpperCase() + contact.contactType.slice(1) 
                            : "—"}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {contact.lastActivityDate 
                          ? formatRelativeDate(contact.lastActivityDate) 
                          : "—"}
                      </TableCell>
                      <TableCell className="text-sm text-gray-500 max-w-[200px]">
                        {contact.noteHistory && Array.isArray(contact.noteHistory) && contact.noteHistory.length > 0 
                          ? <span className="line-clamp-2">{contact.noteHistory[0]?.content || "—"}</span>
                          : contact.notes 
                            ? <span className="line-clamp-2">{contact.notes}</span>
                            : "—"
                        }
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100">
                          {extractAreaCode(contact.phone)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => window.location.href = `tel:${contact.phone}`}
                            title="Call"
                          >
                            <Phone className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => window.location.href = `mailto:${contact.email}`}
                            title="Email"
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditContact(contact)}
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setLocation(`/contacts/${contact.id}`)}
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      No contacts found. Add your first contact to get started.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {contacts && contacts.length > 0 && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <Button variant="outline" size="sm">Previous</Button>
                <Button variant="outline" size="sm">Next</Button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Showing <span className="font-medium">1</span> to{" "}
                    <span className="font-medium">{Math.min(10, contacts.length)}</span> of{" "}
                    <span className="font-medium">{contacts.length}</span> results
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                    <Button variant="outline" size="sm" className="rounded-l-md">
                      <span className="sr-only">Previous</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m15 18-6-6 6-6" />
                      </svg>
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-r-md">
                      <span className="sr-only">Next</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </Button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Contact Form */}
      <ContactForm
        open={openContactForm}
        onOpenChange={setOpenContactForm}
        contact={editingContact}
        onSubmit={handleContactFormSubmit}
      />

      {/* Advanced Filter Form */}
      <AdvancedFilter
        open={openAdvancedFilter}
        onOpenChange={setOpenAdvancedFilter}
        onApplyFilters={(filters) => {
          setSearchQuery(filters.search || "");
          setSortBy(filters.sort || "name");
          if (filters.areaCode) {
            setSelectedSegment(filters.areaCode);
          }
          // Close the filter dialog and force a refetch
          setOpenAdvancedFilter(false);
          setTimeout(() => refetch(), 100);
        }}
      />
    </div>
  );
}
