import { configureStore, createSlice } from "@reduxjs/toolkit";

// 1. 會員狀態 Slice
const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null // { uid, email }
  },
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
    },
    clearUser: (state) => {
      state.user = null;
    }
  }
});

// 2. 購物車狀態 Slice（同步 localStorage）
const loadInitialCart = () => {
  try {
    return JSON.parse(localStorage.getItem("userCart")) || [];
  } catch {
    return [];
  }
};

const cartSlice = createSlice({
  name: "cart",
  initialState: {
    items: loadInitialCart()
  },
  reducers: {
    addToCart: (state, action) => {
      const { product, quantity } = action.payload;
      const existing = state.items.find((i) => i.id === product.id);
      if (existing) {
        existing.quantity = Math.min(product.stock, existing.quantity + quantity);
      } else {
        state.items.push({
          id: product.id,
          titleCN: product.titleCN,
          titleEN: product.titleEN,
          price: product.price,
          imageSrc: product.imageSrc,
          unit: product.unit || "個",
          quantity
        });
      }
      localStorage.setItem("userCart", JSON.stringify(state.items));
    },
    updateQuantity: (state, action) => {
      const { id, change, maxStock } = action.payload;
      const item = state.items.find((i) => i.id === id);
      if (!item) return;
      const nextQty = item.quantity + change;
      if (nextQty <= 0) {
        state.items = state.items.filter((i) => i.id !== id);
      } else if (nextQty <= maxStock) {
        item.quantity = nextQty;
      }
      localStorage.setItem("userCart", JSON.stringify(state.items));
    },
    clearCart: (state) => {
      state.items = [];
      localStorage.removeItem("userCart");
    }
  }
});

export const { setUser, clearUser } = authSlice.actions;
export const { addToCart, updateQuantity, clearCart } = cartSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    cart: cartSlice.reducer
  }
});