
import React, {
  createContext,
  useContext,
  useReducer,
  useEffect
} from "react";

const CartContext = createContext();

const initialState = {
  items: JSON.parse(localStorage.getItem("cart")) || []
};

function cartReducer(state, action) {
  switch (action.type) {

    case "ADD":
      const existing = state.items.find(
        item => item.id === action.payload.id
      );

      if (existing) {
        return {
          ...state,
          items: state.items.map(item =>
            item.id === action.payload.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        };
      }

      return {
        ...state,
        items: [...state.items, {
          ...action.payload,
          quantity: 1
        }]
      };

    case "REMOVE":
      return {
        ...state,
        items: state.items.filter(
          item => item.id !== action.payload
        )
      };

    case "CHANGE_QUANTITY":
      return {
        ...state,
        items: state.items
          .map(item =>
            item.id === action.payload.id
              ? { ...item, quantity: action.payload.quantity }
              : item
          )
          .filter(item => item.quantity > 0)
      };

    case "CLEAR":
      return { items: [] };

    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(
    cartReducer,
    initialState
  );

  useEffect(() => {
    localStorage.setItem(
      "cart",
      JSON.stringify(state.items)
    );
  }, [state.items]);

  return (
    <CartContext.Provider value={{ state, dispatch }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
