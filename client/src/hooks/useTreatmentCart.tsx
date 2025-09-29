import { useState, useCallback, useMemo } from "react";

export interface CartItem {
  id: string;
  serviceId: string;
  serviceName: string;
  price: number;
  duration: number;
  staffMemberId?: string;
  staffName?: string;
  startTime?: Date;
  notes?: string;
}

export interface CartSummary {
  totalPrice: number;
  totalDuration: number;
  itemCount: number;
  earliestStartTime?: Date;
  latestEndTime?: Date;
}

export function useTreatmentCart() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Add item to cart
  const addToCart = useCallback((item: Omit<CartItem, 'id'>) => {
    const newItem: CartItem = {
      ...item,
      id: `cart-item-${Date.now()}-${Math.random()}`,
    };
    setCartItems(prev => [...prev, newItem]);
  }, []);

  // Remove item from cart
  const removeFromCart = useCallback((itemId: string) => {
    setCartItems(prev => prev.filter(item => item.id !== itemId));
  }, []);

  // Update cart item
  const updateCartItem = useCallback((itemId: string, updates: Partial<CartItem>) => {
    setCartItems(prev => prev.map(item => 
      item.id === itemId ? { ...item, ...updates } : item
    ));
  }, []);

  // Clear cart
  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  // Calculate cart summary
  const cartSummary: CartSummary = useMemo(() => {
    const totalPrice = cartItems.reduce((sum, item) => sum + item.price, 0);
    const totalDuration = cartItems.reduce((sum, item) => sum + item.duration, 0);
    const itemCount = cartItems.length;

    // Find earliest start time and latest end time
    const startTimes = cartItems
      .map(item => item.startTime)
      .filter((time): time is Date => time !== undefined)
      .sort((a, b) => a.getTime() - b.getTime());

    const earliestStartTime = startTimes[0];
    const latestEndTime = cartItems.reduce((latest, item) => {
      if (!item.startTime) return latest;
      const endTime = new Date(item.startTime.getTime() + item.duration * 60 * 1000);
      return !latest || endTime > latest ? endTime : latest;
    }, undefined as Date | undefined);

    return {
      totalPrice,
      totalDuration,
      itemCount,
      earliestStartTime,
      latestEndTime,
    };
  }, [cartItems]);

  // Check if a service is already in cart
  const isServiceInCart = useCallback((serviceId: string) => {
    return cartItems.some(item => item.serviceId === serviceId);
  }, [cartItems]);

  // Get cart item by service ID
  const getCartItemByService = useCallback((serviceId: string) => {
    return cartItems.find(item => item.serviceId === serviceId);
  }, [cartItems]);

  // Validate cart for booking
  const validateCart = useCallback(() => {
    const errors: string[] = [];

    if (cartItems.length === 0) {
      errors.push("Please add at least one treatment to your cart");
    }

    // Check that all items have start times
    const itemsWithoutTime = cartItems.filter(item => !item.startTime);
    if (itemsWithoutTime.length > 0) {
      errors.push("Please schedule all treatments before checkout");
    }

    // Check for time conflicts (same staff at same time)
    const conflicts = [];
    for (let i = 0; i < cartItems.length; i++) {
      for (let j = i + 1; j < cartItems.length; j++) {
        const item1 = cartItems[i];
        const item2 = cartItems[j];
        
        if (item1.staffMemberId && item2.staffMemberId && 
            item1.staffMemberId === item2.staffMemberId &&
            item1.startTime && item2.startTime) {
          
          const end1 = new Date(item1.startTime.getTime() + item1.duration * 60 * 1000);
          const end2 = new Date(item2.startTime.getTime() + item2.duration * 60 * 1000);
          
          // Check for overlap
          if (item1.startTime < end2 && end1 > item2.startTime) {
            conflicts.push(`${item1.serviceName} and ${item2.serviceName} have conflicting times with the same staff member`);
          }
        }
      }
    }

    errors.push(...conflicts);
    return errors;
  }, [cartItems]);

  return {
    cartItems,
    cartSummary,
    addToCart,
    removeFromCart,
    updateCartItem,
    clearCart,
    isServiceInCart,
    getCartItemByService,
    validateCart,
  };
}