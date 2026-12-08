
import React from "react";
import { CartProvider } from "./CartContext";
import ShoppingCart from "./ShoppingCart";

function App() {
  return (
    <CartProvider>
      <ShoppingCart />
    </CartProvider>
  );
}

export default App;
