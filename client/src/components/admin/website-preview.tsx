import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Monitor, Smartphone, Tablet, ExternalLink, RefreshCw, Eye } from "lucide-react";

interface WebsitePreviewProps {
  salonSlug: string;
  websiteConfig?: {
    published: boolean;
    templateKey: string;
    theme?: {
      primaryColor: string;
      secondaryColor: string;
      accentColor: string;
    };
  };
  isLoading?: boolean;
}

export function WebsitePreview({ salonSlug, websiteConfig, isLoading }: WebsitePreviewProps) {
  const [selectedDevice, setSelectedDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [previewKey, setPreviewKey] = useState(0);

  const refreshPreview = () => {
    setPreviewKey(prev => prev + 1);
  };

  const previewUrl = `/site/${salonSlug}`;
  const deviceDimensions = {
    desktop: { width: "100%", height: "600px" },
    tablet: { width: "768px", height: "1024px", maxWidth: "100%" },
    mobile: { width: "375px", height: "667px", maxWidth: "100%" },
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-muted rounded w-1/3" />
            <div className="h-96 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <Eye className="h-5 w-5 mr-2" />
                Website Preview
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                See how your website looks across different devices
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant={websiteConfig?.published ? "default" : "secondary"}>
                {websiteConfig?.published ? "Published" : "Draft"}
              </Badge>
              <Button variant="outline" size="sm" onClick={refreshPreview} data-testid="button-refresh-preview">
                <RefreshCw className="h-4 w-4 mr-1" />
                Refresh
              </Button>
              <Button size="sm" asChild data-testid="button-open-new-tab">
                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Open in New Tab
                </a>
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {/* Device Selector */}
          <Tabs value={selectedDevice} onValueChange={(value) => setSelectedDevice(value as any)} className="mb-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="desktop" className="flex items-center" data-testid="tab-desktop-preview">
                <Monitor className="h-4 w-4 mr-2" />
                Desktop
              </TabsTrigger>
              <TabsTrigger value="tablet" className="flex items-center" data-testid="tab-tablet-preview">
                <Tablet className="h-4 w-4 mr-2" />
                Tablet
              </TabsTrigger>
              <TabsTrigger value="mobile" className="flex items-center" data-testid="tab-mobile-preview">
                <Smartphone className="h-4 w-4 mr-2" />
                Mobile
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Preview Frame */}
          <div className="border rounded-lg overflow-hidden bg-muted p-4">
            <div className="flex justify-center">
              <div
                className="border border-gray-300 rounded-lg overflow-hidden bg-white shadow-lg transition-all duration-300"
                style={{
                  width: deviceDimensions[selectedDevice].width,
                  height: deviceDimensions[selectedDevice].height,
                  maxWidth: deviceDimensions[selectedDevice].maxWidth,
                }}
              >
                {/* Browser Frame for Desktop */}
                {selectedDevice === "desktop" && (
                  <div className="bg-gray-100 px-4 py-2 border-b flex items-center space-x-2">
                    <div className="flex space-x-1">
                      <div className="w-3 h-3 bg-red-500 rounded-full" />
                      <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                      <div className="w-3 h-3 bg-green-500 rounded-full" />
                    </div>
                    <div className="flex-1 bg-white rounded px-3 py-1 text-xs text-gray-600">
                      {window.location.origin}{previewUrl}
                    </div>
                  </div>
                )}

                {/* Mobile Frame */}
                {selectedDevice === "mobile" && (
                  <div className="bg-black h-6 rounded-t-lg flex items-center justify-center">
                    <div className="w-1/4 h-1 bg-gray-400 rounded-full" />
                  </div>
                )}

                {/* Preview Content */}
                <div className="relative h-full">
                  <iframe
                    key={`${selectedDevice}-${previewKey}`}
                    src={previewUrl}
                    className="w-full h-full border-0"
                    title={`Website preview - ${selectedDevice}`}
                    data-testid={`preview-iframe-${selectedDevice}`}
                    onLoad={() => {
                      // Could add loading state management here
                    }}
                  />
                  
                  {/* Loading Overlay */}
                  <div className="absolute inset-0 bg-white flex items-center justify-center opacity-0 pointer-events-none transition-opacity duration-300">
                    <div className="text-center">
                      <RefreshCw className="h-8 w-8 animate-spin text-primary mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Loading preview...</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Preview Information */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="text-center p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Template</h4>
              <p className="text-muted-foreground capitalize">
                {websiteConfig?.templateKey || 'default'}
              </p>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Status</h4>
              <p className="text-muted-foreground">
                {websiteConfig?.published ? 'Live Website' : 'Draft Mode'}
              </p>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Device</h4>
              <p className="text-muted-foreground capitalize">
                {selectedDevice} View
              </p>
            </div>
          </div>

          {/* Preview Tips */}
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Preview Tips</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Changes may take a few seconds to appear in the preview</li>
              <li>• Use the refresh button to reload the latest version</li>
              <li>• Test your website on different devices to ensure responsiveness</li>
              <li>• Check that all links and buttons are working correctly</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}