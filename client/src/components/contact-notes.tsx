import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Contact, NoteHistoryEntry } from "@shared/schema";
import { Loader2 } from "lucide-react";
import NoteHistory from "./note-history";

interface ContactNotesProps {
  contact: Contact;
}

export default function ContactNotes({ contact }: ContactNotesProps) {
  const [notes, setNotes] = useState(contact.notes || "");
  const { toast } = useToast();

  const updateNotesMutation = useMutation({
    mutationFn: async (notes: string) => {
      const res = await apiRequest("POST", `/api/contacts/${contact.id}/notes`, { notes });
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Notes updated",
        description: "Contact notes have been updated successfully.",
      });
      // Update the cache to reflect the changes
      queryClient.invalidateQueries({ queryKey: [`/api/contacts/${contact.id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating notes",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateNotesMutation.mutate(notes);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Contact Notes</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add notes about this contact..."
            className="min-h-[120px] mb-4"
          />
          
          <Button 
            type="submit" 
            disabled={updateNotesMutation.isPending}
            className="w-full"
          >
            {updateNotesMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Notes"
            )}
          </Button>
        </form>

        {/* Show note history */}
        {contact.noteHistory && Array.isArray(contact.noteHistory) && contact.noteHistory.length > 0 && (
          <div className="mt-6">
            <NoteHistory notes={Array.isArray(contact.noteHistory) ? contact.noteHistory : []} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}