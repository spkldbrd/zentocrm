import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { getQueryFn } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPhoneNumber, formatDate } from "@/lib/utils";
import { Loader2, ArrowLeft, Mail, Phone, MapPin, Building, User } from "lucide-react";
import ContactNotes from "@/components/contact-notes";
import { Contact } from "@shared/schema";
import { Separator } from "@/components/ui/separator";

export default function ContactDetailPage() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const id = params.id ? parseInt(params.id) : null;

  const { data: contact, isLoading, error } = useQuery<Contact>({
    queryKey: [`/api/contacts/${id}`],
    queryFn: getQueryFn({ on401: "throw" }),
    enabled: id !== null,
  });

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className="px-4 py-8 text-center">
        <h2 className="text-2xl font-semibold text-destructive mb-2">Error Loading Contact</h2>
        <p className="text-muted-foreground mb-4">
          {error ? error.message : "The requested contact could not be found."}
        </p>
        <Button onClick={() => setLocation("/contacts")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Contacts
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Button variant="outline" onClick={() => setLocation("/dashboard")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Contacts
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Contact Info Card */}
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="bg-gradient-to-r from-indigo-600 to-purple-600 text-transparent bg-clip-text">
                {contact.name}
              </CardTitle>
              <CardDescription>{contact.role || "No role specified"}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-3">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Phone</p>
                  <p className="text-muted-foreground">{formatPhoneNumber(contact.phone)}</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Email</p>
                  <p className="text-muted-foreground">{contact.email}</p>
                </div>
              </div>

              {contact.company && (
                <div className="flex items-start space-x-3">
                  <Building className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-medium">Company</p>
                    <p className="text-muted-foreground">{contact.company}</p>
                  </div>
                </div>
              )}

              {contact.address && (
                <div className="flex items-start space-x-3">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-medium">Address</p>
                    <p className="text-muted-foreground whitespace-pre-line">{contact.address}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start space-x-3">
                <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Contact Type</p>
                  <p className="text-muted-foreground capitalize">{contact.contactType || "Not specified"}</p>
                </div>
              </div>

              <Separator />

              <div className="pt-2">
                <p className="text-sm text-muted-foreground">Last activity: {formatDate(contact.lastActivityDate)}</p>
                <p className="text-sm text-muted-foreground">Created: {formatDate(contact.createdAt)}</p>
                {contact.updatedAt && contact.updatedAt !== contact.createdAt && (
                  <p className="text-sm text-muted-foreground">Updated: {formatDate(contact.updatedAt)}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Notes Card */}
        <div className="md:col-span-2">
          <ContactNotes contact={contact} />
        </div>
      </div>
    </div>
  );
}