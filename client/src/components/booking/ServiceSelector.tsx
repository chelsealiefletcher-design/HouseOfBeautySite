import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  Clock, 
  DollarSign, 
  Plus,
  Check,
  Search,
  Filter
} from "lucide-react";
import { useCart } from "./CartContext";
import { useToast } from "@/hooks/use-toast";

interface Service {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration: number;
  category?: string;
}

interface ServiceSelectorProps {
  services: Service[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled?: boolean;
}

export function ServiceSelector({ services, open, onOpenChange, disabled = false }: ServiceSelectorProps) {
  const { addToCart, isServiceInCart } = useCart();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Get unique categories
  const categories = Array.from(new Set(services.map(s => s.category).filter(Boolean)));

  // Filter services
  const filteredServices = services.filter(service => {
    const matchesSearch = service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         service.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || service.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const formatPrice = (price: number) => {
    // Use salon's currency if available, otherwise default to GBP
    const currency = 'GBP'; // TODO: Get from salon context
    const locale = currency === 'GBP' ? 'en-GB' : 'en-US';
    
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
    }).format(price);
  };

  const formatDuration = (duration: number) => {
    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    if (hours > 0 && minutes > 0) {
      return `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${minutes}m`;
    }
  };

  const handleAddToCart = (service: Service) => {
    if (isServiceInCart(service.id)) {
      toast({
        title: "Already in cart",
        description: `${service.name} is already in your cart`,
        variant: "destructive",
      });
      return;
    }

    addToCart({
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      duration: service.duration,
    });

    toast({
      title: "Added to cart",
      description: `${service.name} has been added to your cart`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Select Treatments</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search and Filter */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search treatments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="search-treatments"
              />
            </div>
            {categories.length > 0 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 border rounded-md text-sm"
                data-testid="filter-category"
              >
                <option value="all">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Services Grid */}
          <ScrollArea className="h-[500px]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-4">
              {filteredServices.map((service) => {
                const inCart = isServiceInCart(service.id);
                
                return (
                  <Card 
                    key={service.id} 
                    className={`relative transition-all ${inCart ? 'ring-2 ring-primary' : ''}`}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg" data-testid={`service-name-${service.id}`}>
                          {service.name}
                        </CardTitle>
                        {inCart && (
                          <Badge variant="default" className="ml-2">
                            <Check className="w-3 h-3 mr-1" />
                            In Cart
                          </Badge>
                        )}
                      </div>
                      {service.category && (
                        <Badge variant="secondary" className="w-fit">
                          {service.category}
                        </Badge>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {service.description && (
                        <p className="text-sm text-muted-foreground" data-testid={`service-description-${service.id}`}>
                          {service.description}
                        </p>
                      )}
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-sm">
                          <span className="flex items-center text-muted-foreground">
                            <Clock className="w-4 h-4 mr-1" />
                            {formatDuration(service.duration)}
                          </span>
                          <span className="flex items-center font-semibold">
                            <DollarSign className="w-4 h-4 mr-1" />
                            {formatPrice(service.price)}
                          </span>
                        </div>

                        <Button
                          onClick={() => handleAddToCart(service)}
                          disabled={disabled || inCart}
                          size="sm"
                          variant={inCart ? "secondary" : "default"}
                          data-testid={`add-to-cart-${service.id}`}
                        >
                          {inCart ? (
                            <>
                              <Check className="w-4 h-4 mr-1" />
                              Added
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4 mr-1" />
                              Add to Cart
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {filteredServices.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No treatments found</p>
                <p className="text-sm text-muted-foreground">Try adjusting your search or filter</p>
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}