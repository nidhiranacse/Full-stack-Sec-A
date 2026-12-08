
import React, { createContext, useContext, useReducer, useEffect } from "react";

// 1. Create Context
const CartContext = createContext();

// 2. Initial Products
const products = [
    { id: 1, name: "Laptop", price: 50000 },
    { id: 2, name: "Mobile", price: 20000 },
    { id: 3, name: "Headphones", price: 2000 }
];

// 3. Initial Cart State
const initialState = JSON.parse(localStorage.getItem("cart")) || [];

// 4. Reducer Function
function cartReducer(state, action) {
    switch (action.type) {

        case "ADD":
            const existing = state.find(
                item => item.id === action.payload.id
            );

            if (existing) {
                return state.map(item =>
                    item.id === action.payload.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }

            return [...state, { ...action.payload, quantity: 1 }];

        case "REMOVE":
            return state.filter(
                item => item.id !== action.payload
            );

        case "CHANGE_QUANTITY":
            return state.map(item =>
                item.id === action.payload.id
                    ? { ...item, quantity: Math.max(1, action.payload.quantity) }
                    : item
            );

        case "CLEAR":
            return [];

        default:
            return state;
    }
}

// 5. Context Provider
function CartProvider({ children }) {
    const [cart, dispatch] = useReducer(
        cartReducer,
        initialState
    );

    // Save cart in localStorage
    useEffect(() => {
        localStorage.setItem("cart", JSON.stringify(cart));
    }, [cart]);

    return (
        <CartContext.Provider value={{ cart, dispatch }}>
            {children}
        </CartContext.Provider>
    );
}

// 6. Shopping Cart Component
function ShoppingCart() {
    const { cart, dispatch } = useContext(CartContext);

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    return (
        <div>
            <h2>Shopping Cart</h2>

            <h3>Available Products</h3>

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

            {cart.map(item => (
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
                        dispatch({ type: "REMOVE", payload: item.id })
                    }>
                        Remove
                    </button>
                </div>
            ))}

            <h3>Total Amount: ₹{total}</h3>

            <button onClick={() =>
                dispatch({ type: "CLEAR" })
            }>
                Clear Cart
            </button>
        </div>
    );
}

// 7. Main App Component
function App() {
    return (
        <CartProvider>
            <ShoppingCart />
        </CartProvider>
    );
}

export default App;
