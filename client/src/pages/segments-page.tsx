import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Segment } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Edit, Trash2, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import SegmentForm from "@/components/segment-form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function SegmentsPage() {
  const { toast } = useToast();
  const [openSegmentForm, setOpenSegmentForm] = useState(false);
  const [editingSegment, setEditingSegment] = useState<Segment | null>(null);
  const [segmentToDelete, setSegmentToDelete] = useState<Segment | null>(null);

  // Fetch segments
  const { data: segments, isLoading } = useQuery<Segment[]>({
    queryKey: ["/api/segments"],
  });

  // Fetch contacts for counting
  const { data: contacts } = useQuery<any[]>({
    queryKey: ["/api/contacts"],
  });

  // Count contacts in a segment
  const countContactsInSegment = (segment: Segment) => {
    if (!contacts) return 0;
    
    const areaCodes = segment.areaCodes.split(',').map(code => code.trim());
    return contacts.filter(contact => {
      const contactAreaCode = contact.phone.substring(0, 3);
      return areaCodes.includes(contactAreaCode);
    }).length;
  };

  // Delete segment mutation
  const deleteSegmentMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/segments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/segments"] });
      toast({
        title: "Segment deleted",
        description: "The segment has been successfully deleted.",
      });
      setSegmentToDelete(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete segment: ${error.message}`,
        variant: "destructive",
      });
      setSegmentToDelete(null);
    },
  });

  const handleAddSegment = () => {
    setEditingSegment(null);
    setOpenSegmentForm(true);
  };

  const handleEditSegment = (segment: Segment) => {
    setEditingSegment(segment);
    setOpenSegmentForm(true);
  };

  const handleDeleteSegment = (segment: Segment) => {
    setSegmentToDelete(segment);
  };

  const confirmDeleteSegment = () => {
    if (segmentToDelete) {
      deleteSegmentMutation.mutate(segmentToDelete.id);
    }
  };

  const handleSegmentFormSubmit = (isNew: boolean) => {
    setOpenSegmentForm(false);
    queryClient.invalidateQueries({ queryKey: ["/api/segments"] });
    toast({
      title: isNew ? "Segment created" : "Segment updated",
      description: isNew
        ? "The segment has been successfully created."
        : "The segment has been successfully updated.",
    });
  };

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 text-transparent bg-clip-text">Segments</h1>
          <Button onClick={handleAddSegment}>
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
            Create Segment
          </Button>
        </div>

        <div className="mt-4 bg-white shadow rounded-lg">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Segment Name</TableHead>
                  <TableHead>Area Codes</TableHead>
                  <TableHead>Contact Count</TableHead>
                  <TableHead>Created Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="flex justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    </TableCell>
                  </TableRow>
                ) : segments && segments.length > 0 ? (
                  segments.map((segment) => (
                    <TableRow key={segment.id}>
                      <TableCell>
                        <div className="text-sm font-medium text-gray-900">{segment.name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {segment.areaCodes.split(',').map((code, index) => (
                            <Badge 
                              key={index} 
                              variant="outline"
                              className="bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100"
                            >
                              {code.trim()}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {countContactsInSegment(segment)}
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {formatDate(segment.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditSegment(segment)}
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteSegment(segment)}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      No segments found. Create your first segment to organize contacts by area code.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Add/Edit Segment Form */}
      <SegmentForm
        open={openSegmentForm}
        onOpenChange={setOpenSegmentForm}
        segment={editingSegment}
        onSubmit={handleSegmentFormSubmit}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!segmentToDelete} onOpenChange={() => setSegmentToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the segment "{segmentToDelete?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSegment} className="bg-red-600 hover:bg-red-700">
              {deleteSegmentMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
