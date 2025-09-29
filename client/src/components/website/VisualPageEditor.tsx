import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { PageSection, SalonPage } from "@shared/schema";
import {
  GripVertical,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Save,
  Image as ImageIcon,
  Type,
  Palette,
  Layout,
  Settings,
  Upload,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";

// Section types available for the page builder
const SECTION_TYPES = [
  { id: "hero", name: "Hero Section", icon: Layout, description: "Large banner with title and call-to-action" },
  { id: "services", name: "Services", icon: Settings, description: "Display salon services with pricing" },
  { id: "staff", name: "Staff Team", icon: Type, description: "Showcase team members and specialties" },
  { id: "testimonials", name: "Testimonials", icon: Type, description: "Customer reviews and ratings" },
  { id: "contact", name: "Contact & CTA", icon: Type, description: "Contact information and booking CTA" },
  { id: "gallery", name: "Gallery", icon: ImageIcon, description: "Photo gallery of work and salon" },
];

// Form schemas for different section types
const heroSectionSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  backgroundImage: z.string().optional(),
  backgroundType: z.enum(["image", "gradient", "color"]).default("gradient"),
  showTrustBadges: z.boolean().default(true),
  showContactInfo: z.boolean().default(true),
  primaryCTA: z.object({
    text: z.string().min(1, "CTA text is required"),
    link: z.string().min(1, "CTA link is required"),
    style: z.enum(["primary", "secondary", "outline"]).default("primary"),
  }).optional(),
  secondaryCTA: z.object({
    text: z.string().min(1, "CTA text is required"),
    link: z.string().min(1, "CTA link is required"),
    style: z.enum(["primary", "secondary", "outline"]).default("outline"),
  }).optional(),
});

const servicesSectionSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  showPricing: z.boolean().default(true),
  showDuration: z.boolean().default(true),
  showBookingButton: z.boolean().default(true),
  layout: z.enum(["grid", "list"]).default("grid"),
  columns: z.enum(["2", "3", "4"]).default("3"),
  maxItems: z.number().optional(),
});

const staffSectionSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  showBio: z.boolean().default(true),
  showSpecialties: z.boolean().default(true),
  layout: z.enum(["grid", "list"]).default("grid"),
  columns: z.enum(["2", "3", "4"]).default("3"),
});

interface VisualPageEditorProps {
  salonId: string;
  pageSlug: string;
  pageType: "home" | "services" | "about" | "booking" | "custom";
}

export function VisualPageEditor({ salonId, pageSlug, pageType }: VisualPageEditorProps) {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [selectedSection, setSelectedSection] = useState<PageSection | null>(null);
  const [isAddingSectionOpen, setIsAddingSectionOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const { toast } = useToast();

  // Fetch page data with proper typing
  const { data: pageData, isLoading } = useQuery<SalonPage>({
    queryKey: [`/api/salons/${salonId}/pages/${pageSlug}`],
    enabled: !!salonId && !!pageSlug,
  });

  // Initialize sections from page data
  useEffect(() => {
    if (pageData?.sections && Array.isArray(pageData.sections)) {
      setSections(pageData.sections.map((section: any, index: number) => ({
        id: section.id || `section-${index}`,
        type: section.type || "custom",
        order: index,
        content: section.content || section.data || {},
        styles: section.styles || {},
      })));
    }
  }, [pageData]);

  // Save page mutation with comprehensive cache invalidation
  const savePageMutation = useMutation({
    mutationFn: async (data: { sections: PageSection[] }) => {
      console.log("Saving page sections:", data.sections);
      return await apiRequest(`/api/salons/${salonId}/pages/${pageSlug}`, {
        method: "PATCH",
        body: JSON.stringify({
          sections: data.sections.map(({ order, ...section }) => section),
        }),
      });
    },
    onSuccess: () => {
      // Invalidate all relevant caches to ensure changes appear on live website
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/pages/${pageSlug}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/salons/${salonId}/pages`] });
      queryClient.invalidateQueries({ queryKey: ['/api/public/site'] });
      queryClient.invalidateQueries({ queryKey: ['/api/public'] });
      
      // Force refetch the current page data to ensure UI reflects saved changes
      queryClient.refetchQueries({ queryKey: [`/api/salons/${salonId}/pages/${pageSlug}`] });
      
      toast({
        title: "✅ Page Saved Successfully!",
        description: "Your changes are now live on your website. Check the preview to see them.",
      });
    },
    onError: (error: Error) => {
      console.error("Save error:", error);
      toast({
        title: "❌ Save Failed",
        description: error.message || "Failed to save page changes. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle drag and drop reordering
  const handleDragEnd = (result: any) => {
    if (!result.destination) return;

    const newSections = Array.from(sections);
    const [reorderedSection] = newSections.splice(result.source.index, 1);
    newSections.splice(result.destination.index, 0, reorderedSection);

    // Update order numbers
    const updatedSections = newSections.map((section, index) => ({
      ...section,
      order: index,
    }));

    setSections(updatedSections);
  };

  // Add new section
  const addSection = (sectionType: string) => {
    const newSection: PageSection = {
      id: `section-${Date.now()}`,
      type: sectionType as any,
      order: sections.length,
      content: getDefaultSectionData(sectionType),
      styles: {},
    };

    setSections([...sections, newSection]);
    setSelectedSection(newSection);
    setIsAddingSectionOpen(false);
  };

  // Delete section
  const deleteSection = (sectionId: string) => {
    const updatedSections = sections
      .filter(section => section.id !== sectionId)
      .map((section, index) => ({ ...section, order: index }));
    
    setSections(updatedSections);
    setSelectedSection(null);
  };

  // Get default data for new sections
  const getDefaultSectionData = (sectionType: string) => {
    switch (sectionType) {
      case "hero":
        return {
          title: "Welcome to Our Salon",
          subtitle: "LUXURY BEAUTY EXPERIENCE",
          description: "Transform your look with our expert team",
          backgroundType: "gradient",
          showTrustBadges: true,
          showContactInfo: true,
          primaryCTA: {
            text: "Book Appointment",
            link: "/booking",
            style: "primary",
          },
        };
      case "services":
        return {
          title: "Our Services",
          subtitle: "PREMIUM TREATMENTS",
          description: "Discover our range of professional beauty services",
          showPricing: true,
          showDuration: true,
          showBookingButton: true,
          layout: "grid",
          columns: "3",
        };
      case "staff":
        return {
          title: "Meet Our Team",
          subtitle: "EXPERT PROFESSIONALS",
          description: "Our talented team is here to help you look and feel your best",
          showBio: true,
          showSpecialties: true,
          layout: "grid",
          columns: "3",
        };
      default:
        return {};
    }
  };

  // Preview mode icon map
  const previewIcons = {
    desktop: Monitor,
    tablet: Tablet,
    mobile: Smartphone,
  };

  if (isLoading) {
    return <div>Loading page editor...</div>;
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Left Sidebar - Section List & Controls */}
      <div className="w-80 bg-white dark:bg-gray-800 border-r flex flex-col">
        {/* Sticky Header with Save Button */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 p-4 border-b z-10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Page Editor</h3>
            <Button
              size="sm"
              onClick={() => savePageMutation.mutate({ sections })}
              disabled={savePageMutation.isPending}
              data-testid="save-page-button"
              className="shadow-md"
            >
              <Save className="h-4 w-4 mr-2" />
              {savePageMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>

          {/* Preview Mode Toggle */}
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-700 rounded-lg">
            {(["desktop", "tablet", "mobile"] as const).map((mode) => {
              const Icon = previewIcons[mode];
              return (
                <Button
                  key={mode}
                  variant={previewMode === mode ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setPreviewMode(mode)}
                  className="flex-1"
                >
                  <Icon className="h-4 w-4" />
                </Button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Add Section Button */}
          <div className="p-4 border-b">
          <Dialog open={isAddingSectionOpen} onOpenChange={setIsAddingSectionOpen}>
            <DialogTrigger asChild>
              <Button className="w-full" data-testid="add-section-button">
                <Plus className="h-4 w-4 mr-2" />
                Add Section
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[95vw] max-w-[95vw] h-[85vh] max-h-[85vh] sm:w-auto sm:max-w-2xl sm:h-auto sm:max-h-[90vh] p-3 sm:p-6">
              <DialogHeader className="pb-3">
                <DialogTitle className="text-lg sm:text-xl">Add New Section</DialogTitle>
              </DialogHeader>
              <div className="overflow-y-auto flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {SECTION_TYPES.map((sectionType) => {
                  const Icon = sectionType.icon;
                  return (
                    <Card
                      key={sectionType.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => addSection(sectionType.id)}
                    >
                      <CardContent className="p-3 sm:p-4 text-center">
                        <Icon className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-2 text-primary" />
                        <h4 className="font-semibold mb-1 text-sm sm:text-base">{sectionType.name}</h4>
                        <p className="text-xs text-muted-foreground hidden sm:block">
                          {sectionType.description}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Sections List */}
        <div className="p-4">
          <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
            Page Sections
          </h4>
          
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="sections">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                  {sections.map((section, index) => (
                    <Draggable key={section.id} draggableId={section.id} index={index}>
                      {(provided, snapshot) => (
                        <Card
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className={`cursor-pointer transition-all ${
                            selectedSection?.id === section.id
                              ? "ring-2 ring-primary"
                              : ""
                          } ${snapshot.isDragging ? "shadow-lg" : ""}`}
                          onClick={() => setSelectedSection(section)}
                        >
                          <CardContent className="p-3">
                            <div className="flex items-center gap-3">
                              <div
                                {...provided.dragHandleProps}
                                className="cursor-grab active:cursor-grabbing"
                              >
                                <GripVertical className="h-4 w-4 text-muted-foreground" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-xs">
                                    {section.type}
                                  </Badge>
                                </div>
                                <p className="text-sm font-medium truncate">
                                  {section.content?.title || `${section.type} section`}
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteSection(section.id);
                                }}
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex">
        {/* Preview Area */}
        <div className="flex-1 p-6 overflow-auto">
          <div
            className={`mx-auto bg-white dark:bg-gray-800 shadow-xl transition-all duration-300 ${
              previewMode === "desktop"
                ? "max-w-full"
                : previewMode === "tablet"
                ? "max-w-3xl"
                : "max-w-sm"
            }`}
          >
            {/* Preview content would render here */}
            <div className="min-h-screen">
              <div className="p-8 text-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                <Monitor className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Live Preview</h3>
                <p className="text-muted-foreground">
                  Select a section to edit, or add a new section to get started.
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  {sections.length} section{sections.length !== 1 ? "s" : ""} configured
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Section Editor */}
        {selectedSection && (
          <div className="w-80 bg-white dark:bg-gray-800 border-l overflow-y-auto">
            <SectionEditor
              section={selectedSection}
              onUpdate={(updatedSection) => {
                setSections(sections.map(s => 
                  s.id === updatedSection.id ? updatedSection : s
                ));
                setSelectedSection(updatedSection);
              }}
              salonId={salonId}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// Section Editor Component
interface SectionEditorProps {
  section: PageSection;
  onUpdate: (section: PageSection) => void;
  salonId: string;
}

function SectionEditor({ section, onUpdate, salonId }: SectionEditorProps) {
  const renderSectionEditor = () => {
    switch (section.type) {
      case "hero":
        return <HeroSectionEditor section={section} onUpdate={onUpdate} salonId={salonId} />;
      case "services":
        return <ServicesSectionEditor section={section} onUpdate={onUpdate} />;
      case "staff":
        return <StaffSectionEditor section={section} onUpdate={onUpdate} />;
      default:
        return <GenericSectionEditor section={section} onUpdate={onUpdate} />;
    }
  };

  return (
    <div className="p-4">
      <div className="mb-4">
        <h3 className="text-lg font-semibold capitalize">{section.type} Section</h3>
        <p className="text-sm text-muted-foreground">
          Customize the content and appearance of this section.
        </p>
      </div>
      {renderSectionEditor()}
    </div>
  );
}

// Hero Section Editor
function HeroSectionEditor({ section, onUpdate, salonId }: SectionEditorProps) {
  const form = useForm({
    resolver: zodResolver(heroSectionSchema),
    defaultValues: section.content || {},
  });

  const handleUpdate = (data: any) => {
    onUpdate({
      ...section,
      content: { ...section.content, ...data },
    });
  };

  return (
    <Form {...form}>
      <div className="space-y-4">
        <Tabs defaultValue="content">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="design">Design</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
          </TabsList>
          
          <TabsContent value="content" className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        handleUpdate({ title: e.target.value });
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="subtitle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subtitle</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        handleUpdate({ subtitle: e.target.value });
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        handleUpdate({ description: e.target.value });
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TabsContent>

          <TabsContent value="design" className="space-y-4">
            <FormField
              control={form.control}
              name="backgroundType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Background Type</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      field.onChange(value);
                      handleUpdate({ backgroundType: value });
                    }}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="gradient">Gradient</SelectItem>
                      <SelectItem value="image">Image</SelectItem>
                      <SelectItem value="color">Solid Color</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.watch("backgroundType") === "image" && (
              <div>
                <FormLabel>Background Image</FormLabel>
                <MediaUploader salonId={salonId} onUpload={(url) => handleUpdate({ backgroundImage: url })} />
              </div>
            )}
          </TabsContent>

          <TabsContent value="advanced" className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <FormLabel>Show Trust Badges</FormLabel>
                <Switch
                  checked={form.watch("showTrustBadges")}
                  onCheckedChange={(checked) => handleUpdate({ showTrustBadges: checked })}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <FormLabel>Show Contact Info</FormLabel>
                <Switch
                  checked={form.watch("showContactInfo")}
                  onCheckedChange={(checked) => handleUpdate({ showContactInfo: checked })}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Form>
  );
}

// Services Section Editor
function ServicesSectionEditor({ section, onUpdate }: Omit<SectionEditorProps, "salonId">) {
  const form = useForm({
    resolver: zodResolver(servicesSectionSchema),
    defaultValues: section.content || {},
  });

  const handleUpdate = (data: any) => {
    onUpdate({
      ...section,
      content: { ...section.content, ...data },
    });
  };

  return (
    <Form {...form}>
      <div className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    handleUpdate({ title: e.target.value });
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="layout"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Layout</FormLabel>
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  handleUpdate({ layout: value });
                }}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="grid">Grid</SelectItem>
                  <SelectItem value="list">List</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="columns"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Columns</FormLabel>
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  handleUpdate({ columns: value });
                }}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="2">2 Columns</SelectItem>
                  <SelectItem value="3">3 Columns</SelectItem>
                  <SelectItem value="4">4 Columns</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FormLabel>Show Pricing</FormLabel>
            <Switch
              checked={form.watch("showPricing")}
              onCheckedChange={(checked) => handleUpdate({ showPricing: checked })}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <FormLabel>Show Duration</FormLabel>
            <Switch
              checked={form.watch("showDuration")}
              onCheckedChange={(checked) => handleUpdate({ showDuration: checked })}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <FormLabel>Show Booking Button</FormLabel>
            <Switch
              checked={form.watch("showBookingButton")}
              onCheckedChange={(checked) => handleUpdate({ showBookingButton: checked })}
            />
          </div>
        </div>
      </div>
    </Form>
  );
}

// Staff Section Editor
function StaffSectionEditor({ section, onUpdate }: Omit<SectionEditorProps, "salonId">) {
  const form = useForm({
    resolver: zodResolver(staffSectionSchema),
    defaultValues: section.content || {},
  });

  const handleUpdate = (data: any) => {
    onUpdate({
      ...section,
      content: { ...section.content, ...data },
    });
  };

  return (
    <Form {...form}>
      <div className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    handleUpdate({ title: e.target.value });
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FormLabel>Show Bio</FormLabel>
            <Switch
              checked={form.watch("showBio")}
              onCheckedChange={(checked) => handleUpdate({ showBio: checked })}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <FormLabel>Show Specialties</FormLabel>
            <Switch
              checked={form.watch("showSpecialties")}
              onCheckedChange={(checked) => handleUpdate({ showSpecialties: checked })}
            />
          </div>
        </div>
      </div>
    </Form>
  );
}

// Generic Section Editor for unknown section types
function GenericSectionEditor({ section, onUpdate }: Omit<SectionEditorProps, "salonId">) {
  return (
    <div className="text-center py-8">
      <Settings className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
      <h4 className="text-lg font-semibold mb-2">Section Editor</h4>
      <p className="text-muted-foreground">
        Editor for {section.type} sections is coming soon.
      </p>
    </div>
  );
}

// Media Uploader Component
interface MediaUploaderProps {
  salonId: string;
  onUpload: (url: string) => void;
}

function MediaUploader({ salonId, onUpload }: MediaUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`/api/salons/${salonId}/media/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");

      const result = await response.json();
      onUpload(result.url);
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        disabled={isUploading}
        className="hidden"
        id="media-upload"
      />
      <label
        htmlFor="media-upload"
        className="flex items-center justify-center gap-2 w-full p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      >
        <Upload className="h-5 w-5" />
        {isUploading ? "Uploading..." : "Upload Image"}
      </label>
    </div>
  );
}