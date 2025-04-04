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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Segment } from "@shared/schema";
import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

// Define the form schema
const advancedFilterSchema = z.object({
  filterName: z.boolean().optional(),
  nameValue: z.string().optional(),
  filterAreaCode: z.boolean().optional(),
  areaCodeValue: z.string().optional(),
  filterCompany: z.boolean().optional(),
  companyValue: z.string().optional(),
  filterContactType: z.boolean().optional(),
  contactTypeValue: z.string().optional(),
  filterLastActivity: z.boolean().optional(),
  lastActivityValue: z.string().optional(),
  saveAsSegment: z.boolean().optional(),
  newSegmentName: z.string().optional(),
});

type AdvancedFilterValues = z.infer<typeof advancedFilterSchema>;

// Filter results type
export interface FilterResults {
  search?: string;
  sort?: string;
  areaCode?: string;
  contactType?: string;
  lastActivity?: string;
}

interface AdvancedFilterProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApplyFilters: (filters: FilterResults) => void;
}

export default function AdvancedFilter({
  open,
  onOpenChange,
  onApplyFilters,
}: AdvancedFilterProps) {
  const { toast } = useToast();
  const [saveAsSegment, setSaveAsSegment] = useState(false);

  // Fetch segments to avoid duplicate names
  const { data: segments } = useQuery<Segment[]>({
    queryKey: ["/api/segments"],
    enabled: open,
  });

  const form = useForm<AdvancedFilterValues>({
    resolver: zodResolver(advancedFilterSchema),
    defaultValues: {
      filterName: false,
      nameValue: "",
      filterAreaCode: false,
      areaCodeValue: "",
      filterCompany: false,
      companyValue: "",
      filterContactType: false,
      contactTypeValue: "",
      filterLastActivity: false,
      lastActivityValue: "30",
      saveAsSegment: false,
      newSegmentName: "",
    },
  });

  // Watch the saveAsSegment field to show/hide the segment name field
  const watchSaveAsSegment = form.watch("saveAsSegment");

  // Create segment mutation
  const createSegmentMutation = useMutation({
    mutationFn: async ({ name, areaCodes }: { name: string; areaCodes: string }) => {
      const res = await apiRequest("POST", "/api/segments", {
        name,
        areaCodes,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/segments"] });
      toast({
        title: "Segment created",
        description: "Your filter has been saved as a segment.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error creating segment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (values: AdvancedFilterValues) => {
    const filters: FilterResults = {};
    let searchTerms: string[] = [];

    // Build search query from all enabled filters except area code
    if (values.filterName && values.nameValue) {
      searchTerms.push(values.nameValue);
    }

    if (values.filterCompany && values.companyValue) {
      searchTerms.push(values.companyValue);
    }

    // Set area code filter separately
    if (values.filterAreaCode && values.areaCodeValue) {
      filters.areaCode = values.areaCodeValue;
    }

    // Set contact type filter
    if (values.filterContactType && values.contactTypeValue) {
      filters.contactType = values.contactTypeValue;
    }

    // Set last activity filter
    if (values.filterLastActivity && values.lastActivityValue) {
      filters.lastActivity = values.lastActivityValue;
    }

    // If any search terms, join them
    if (searchTerms.length > 0) {
      filters.search = searchTerms.join(" ");
    }

    // If saving as segment and area codes are provided
    if (values.saveAsSegment && values.newSegmentName && values.filterAreaCode && values.areaCodeValue) {
      // Check if segment name already exists
      const segmentExists = segments?.some(
        (segment) => segment.name.toLowerCase() === values.newSegmentName?.toLowerCase()
      );

      if (segmentExists) {
        toast({
          title: "Segment name already exists",
          description: "Please choose a different name for your segment.",
          variant: "destructive",
        });
        return;
      }

      createSegmentMutation.mutate({
        name: values.newSegmentName,
        areaCodes: values.areaCodeValue,
      });
    }

    // Apply filters
    onApplyFilters(filters);
  };

  const handleClearFilters = () => {
    form.reset();
    setSaveAsSegment(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Advanced Filters</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-700">Filter By</h3>
              
              {/* Name filter */}
              <div className="flex items-center gap-x-3">
                <FormField
                  control={form.control}
                  name="filterName"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">Name</FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nameValue"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Enter name..."
                          disabled={!form.watch("filterName")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Area Code filter */}
              <div className="flex items-center gap-x-3">
                <FormField
                  control={form.control}
                  name="filterAreaCode"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">Area Code</FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="areaCodeValue"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Enter area codes (e.g. 212, 415, 312)"
                          disabled={!form.watch("filterAreaCode")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Company filter */}
              <div className="flex items-center gap-x-3">
                <FormField
                  control={form.control}
                  name="filterCompany"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">Company</FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="companyValue"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Enter company name..."
                          disabled={!form.watch("filterCompany")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Contact Type filter */}
              <div className="flex items-center gap-x-3">
                <FormField
                  control={form.control}
                  name="filterContactType"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">Contact Type</FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="contactTypeValue"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={!form.watch("filterContactType")}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="client">Client</SelectItem>
                          <SelectItem value="prospect">Prospect</SelectItem>
                          <SelectItem value="partner">Partner</SelectItem>
                          <SelectItem value="vendor">Vendor</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Last Activity filter */}
              <div className="flex items-center gap-x-3">
                <FormField
                  control={form.control}
                  name="filterLastActivity"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal">Last Activity</FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastActivityValue"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={!form.watch("filterLastActivity")}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select period..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="7">Last 7 days</SelectItem>
                          <SelectItem value="30">Last 30 days</SelectItem>
                          <SelectItem value="90">Last 90 days</SelectItem>
                          <SelectItem value="365">Last year</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Save as segment option */}
            <div className="flex items-center space-x-2 pt-2">
              <FormField
                control={form.control}
                name="saveAsSegment"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-3 space-y-0">
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={(checked) => {
                          field.onChange(checked);
                          setSaveAsSegment(checked);
                        }}
                      />
                    </FormControl>
                    <FormLabel className="font-normal">Save as Segment</FormLabel>
                  </FormItem>
                )}
              />
            </div>

            {/* Segment name input (conditional) */}
            {watchSaveAsSegment && (
              <FormField
                control={form.control}
                name="newSegmentName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Segment Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter segment name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleClearFilters}
              >
                Clear
              </Button>
              <Button 
                type="submit"
                disabled={createSegmentMutation.isPending}
              >
                {createSegmentMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Applying...
                  </>
                ) : (
                  "Apply Filters"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
