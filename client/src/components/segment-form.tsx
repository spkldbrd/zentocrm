import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Segment, segmentSchema } from "@shared/schema";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Loader2 } from "lucide-react";

interface SegmentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  segment: Segment | null;
  onSubmit: (isNew: boolean) => void;
}

export default function SegmentForm({
  open,
  onOpenChange,
  segment,
  onSubmit,
}: SegmentFormProps) {
  const { toast } = useToast();
  const isNewSegment = !segment;

  const form = useForm<z.infer<typeof segmentSchema>>({
    resolver: zodResolver(segmentSchema),
    defaultValues: {
      name: segment?.name || "",
      areaCodes: segment?.areaCodes || "",
    },
  });

  const createSegmentMutation = useMutation({
    mutationFn: async (data: z.infer<typeof segmentSchema>) => {
      const res = await apiRequest("POST", "/api/segments", data);
      return res.json();
    },
    onSuccess: () => {
      onSubmit(true);
    },
    onError: (error: Error) => {
      toast({
        title: "Error creating segment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateSegmentMutation = useMutation({
    mutationFn: async (data: z.infer<typeof segmentSchema>) => {
      if (!segment) return null;
      const res = await apiRequest("PUT", `/api/segments/${segment.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      onSubmit(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating segment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (values: z.infer<typeof segmentSchema>) => {
    if (isNewSegment) {
      createSegmentMutation.mutate(values);
    } else {
      updateSegmentMutation.mutate(values);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isNewSegment ? "Create Segment" : "Edit Segment"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Segment Name</FormLabel>
                  <FormControl>
                    <Input placeholder="East Coast" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="areaCodes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Area Codes (comma separated)</FormLabel>
                  <FormControl>
                    <Input placeholder="212, 718, 646" {...field} />
                  </FormControl>
                  <FormDescription>
                    Enter area codes separated by commas (e.g. 212, 718, 646)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createSegmentMutation.isPending || updateSegmentMutation.isPending}
              >
                {(createSegmentMutation.isPending || updateSegmentMutation.isPending) ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isNewSegment ? "Creating..." : "Updating..."}
                  </>
                ) : (
                  isNewSegment ? "Create Segment" : "Update Segment"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
