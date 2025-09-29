import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { 
  ShoppingCart, 
  X, 
  Clock, 
  DollarSign, 
  CalendarIcon, 
  User,
  Plus,
  Edit3
} from "lucide-react";
import { format } from "date-fns";
import { CartItem } from "@/hooks/useTreatmentCart";
import { useCart } from "./CartContext";
import { useToast } from "@/hooks/use-toast";

interface TreatmentCartProps {
  availableStaff?: any[];
  onCheckout?: () => void;
  disabled?: boolean;
}

interface TimeSlotPickerProps {
  cartItem: CartItem;
  availableStaff: any[];
  onUpdate: (updates: Partial<CartItem>) => void;
}

function TimeSlotPicker({ cartItem, availableStaff, onUpdate }: TimeSlotPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    cartItem.startTime ? new Date(cartItem.startTime) : undefined
  );
  const [selectedTime, setSelectedTime] = useState(
    cartItem.startTime ? format(cartItem.startTime, "HH:mm") : ""
  );
  const [selectedStaff, setSelectedStaff] = useState(cartItem.staffMemberId || "");
  const [notes, setNotes] = useState(cartItem.notes || "");

  // Generate time slots (9 AM to 6 PM, 30-minute intervals)
  const timeSlots = [];
  for (let hour = 9; hour <= 17; hour++) {
    timeSlots.push(`${hour.toString().padStart(2, '0')}:00`);
    if (hour < 17) {
      timeSlots.push(`${hour.toString().padStart(2, '0')}:30`);
    }
  }

  const handleSave = () => {
    if (selectedDate && selectedTime) {
      const [hours, minutes] = selectedTime.split(':').map(Number);
      const startTime = new Date(selectedDate);
      startTime.setHours(hours, minutes, 0, 0);

      const staffMember = (selectedStaff && selectedStaff !== "any") ? availableStaff.find(staff => staff.id === selectedStaff) : undefined;
      
      onUpdate({
        startTime,
        staffMemberId: (selectedStaff && selectedStaff !== "any") ? selectedStaff : (availableStaff[0]?.id || undefined),
        staffName: staffMember?.firstName ? `${staffMember.firstName} ${staffMember.lastName}` : undefined,
        notes,
      });
      setIsOpen(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`schedule-treatment-${cartItem.id}`}>
          {cartItem.startTime ? (
            <>
              <Edit3 className="w-4 h-4 mr-1" />
              {format(cartItem.startTime, "MMM d, h:mm a")}
            </>
          ) : (
            <>
              <CalendarIcon className="w-4 h-4 mr-1" />
              Schedule
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule {cartItem.serviceName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Date Selection */}
          <div>
            <label className="text-sm font-medium">Date</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {selectedDate ? format(selectedDate, "PPP") : "Select date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(date) => date < new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Time Selection */}
          <div>
            <label className="text-sm font-medium">Time</label>
            <Select value={selectedTime} onValueChange={setSelectedTime}>
              <SelectTrigger data-testid="select-time">
                <SelectValue placeholder="Select time" />
              </SelectTrigger>
              <SelectContent>
                {timeSlots.map(time => (
                  <SelectItem key={time} value={time}>
                    {format(new Date(`2024-01-01 ${time}`), "h:mm a")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Staff Selection */}
          {availableStaff.length > 0 && (
            <div>
              <label className="text-sm font-medium">Staff Member (Optional)</label>
              <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                <SelectTrigger data-testid="select-staff">
                  <SelectValue placeholder="Any available staff" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any available staff</SelectItem>
                  {availableStaff.map(staff => (
                    <SelectItem key={staff.id} value={staff.id}>
                      {staff.firstName} {staff.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="text-sm font-medium">Notes (Optional)</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any special requests or notes..."
              className="resize-none"
              rows={3}
              data-testid="treatment-notes"
            />
          </div>

          <Button 
            onClick={handleSave} 
            className="w-full"
            disabled={!selectedDate || !selectedTime}
            data-testid="save-treatment-schedule"
          >
            Save Schedule
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TreatmentCart({ availableStaff = [], onCheckout, disabled = false }: TreatmentCartProps) {
  const { 
    cartItems, 
    cartSummary, 
    removeFromCart, 
    updateCartItem, 
    clearCart,
    validateCart 
  } = useCart();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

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

  const handleCheckout = () => {
    const errors = validateCart();
    if (errors.length > 0) {
      toast({
        title: "Cannot proceed to checkout",
        description: errors.join(". "),
        variant: "destructive",
      });
      return;
    }

    onCheckout?.();
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="relative"
          disabled={disabled}
          data-testid="open-treatment-cart"
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          Cart
          {cartSummary.itemCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center"
              data-testid="cart-item-count"
            >
              {cartSummary.itemCount}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Treatment Cart</span>
            {cartItems.length > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={clearCart}
                data-testid="clear-cart"
              >
                Clear All
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        {cartItems.length === 0 ? (
          <div className="text-center py-8">
            <ShoppingCart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Your cart is empty</p>
            <p className="text-sm text-muted-foreground">Add treatments to get started</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Cart Items */}
            <div className="space-y-3">
              {cartItems.map((item) => (
                <Card key={item.id} className="relative">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold" data-testid={`cart-item-name-${item.id}`}>
                          {item.serviceName}
                        </h4>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center">
                            <Clock className="w-4 h-4 mr-1" />
                            {formatDuration(item.duration)}
                          </span>
                          <span className="flex items-center">
                            <DollarSign className="w-4 h-4 mr-1" />
                            {formatPrice(item.price)}
                          </span>
                          {item.staffName && (
                            <span className="flex items-center">
                              <User className="w-4 h-4 mr-1" />
                              {item.staffName}
                            </span>
                          )}
                        </div>
                        
                        {/* Schedule Info */}
                        <div className="mt-3 flex items-center gap-2">
                          <TimeSlotPicker
                            cartItem={item}
                            availableStaff={availableStaff}
                            onUpdate={(updates) => updateCartItem(item.id, updates)}
                          />
                          {item.startTime && (
                            <Badge variant="secondary">
                              {format(item.startTime, "MMM d, h:mm a")}
                            </Badge>
                          )}
                        </div>

                        {item.notes && (
                          <p className="mt-2 text-sm text-muted-foreground italic">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFromCart(item.id)}
                        className="text-destructive hover:text-destructive"
                        data-testid={`remove-cart-item-${item.id}`}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Separator />

            {/* Cart Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span>Total Treatments:</span>
                  <span data-testid="cart-total-treatments">{cartSummary.itemCount}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Duration:</span>
                  <span data-testid="cart-total-duration">{formatDuration(cartSummary.totalDuration)}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total Price:</span>
                  <span data-testid="cart-total-price">{formatPrice(cartSummary.totalPrice)}</span>
                </div>
                
                {cartSummary.earliestStartTime && cartSummary.latestEndTime && (
                  <div className="text-sm text-muted-foreground">
                    <p>
                      Session: {format(cartSummary.earliestStartTime, "MMM d, h:mm a")} - {format(cartSummary.latestEndTime, "h:mm a")}
                    </p>
                  </div>
                )}

                <Button 
                  onClick={handleCheckout}
                  className="w-full mt-4"
                  disabled={cartSummary.itemCount === 0 || disabled}
                  data-testid="proceed-to-checkout"
                >
                  Proceed to Checkout
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}