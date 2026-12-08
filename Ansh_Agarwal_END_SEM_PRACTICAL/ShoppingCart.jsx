
import React from "react";
import { useCart } from "./CartContext";

function ShoppingCart() {
  const { state, dispatch } = useCart();

  const products = [
    { id: 1, name: "Laptop", price: 50000 },
    { id: 2, name: "Headphones", price: 2000 },
    { id: 3, name: "Keyboard", price: 1500 }
  ];

  const total = state.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <div>
      <h2>Shopping Cart</h2>

      <h3>Products</h3>

      {products.map(product => (
        <div key={product.id}>
          {product.name} - ₹{product.price}

          <button onClick={() =>
            dispatch({ type: "ADD", payload: product })
          }>
            Add to Cart
          </button>
        </div>
      ))}

      <h3>Cart Items</h3>

      {state.items.map(item => (
        <div key={item.id}>
          {item.name} - ₹{item.price}

          <button onClick={() =>
            dispatch({
              type: "CHANGE_QUANTITY",
              payload: {
                id: item.id,
                quantity: item.quantity - 1
              }
            })
          }>
            -
          </button>

          {item.quantity}

          <button onClick={() =>
            dispatch({
              type: "CHANGE_QUANTITY",
              payload: {
                id: item.id,
                quantity: item.quantity + 1
              }
            })
          }>
            +
          </button>

          <button onClick={() =>
            dispatch({
              type: "REMOVE",
              payload: item.id
            })
          }>
            Remove
          </button>
        </div>
      ))}

      <h3>Total: ₹{total}</h3>

      <button onClick={() =>
        dispatch({ type: "CLEAR" })
      }>
        Clear Cart
      </button>
    </div>
  );
}

export default ShoppingCart;
