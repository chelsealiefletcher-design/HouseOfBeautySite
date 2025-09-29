import { createContext, useContext } from "react";
import { useTreatmentCart } from "@/hooks/useTreatmentCart";

const CartContext = createContext<ReturnType<typeof useTreatmentCart> | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const cart = useTreatmentCart();

  return (
    <CartContext.Provider value={cart}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}