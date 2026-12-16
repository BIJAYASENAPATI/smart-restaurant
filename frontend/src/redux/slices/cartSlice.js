import { createSlice } from "@reduxjs/toolkit";

const CART_STORAGE_KEY = "dineSyncCart";

const loadInitialCart = () => {
  try {
    const raw = sessionStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return { items: [], orderInstructions: "" };

    const parsed = JSON.parse(raw);
    const currentSessionId = sessionStorage.getItem("sessionId");
    const currentGuestId = sessionStorage.getItem("guestId");

    if (
      currentSessionId &&
      currentGuestId &&
      parsed.sessionId === currentSessionId &&
      parsed.guestId === currentGuestId &&
      Array.isArray(parsed.items)
    ) {
      return {
        items: parsed.items,
        orderInstructions: parsed.orderInstructions || "",
      };
    }
  } catch {
    // Ignore corrupted storage
  }

  return { items: [], orderInstructions: "" };
};

const saveCartToStorage = (state) => {
  try {
    const sessionId = sessionStorage.getItem("sessionId");
    const guestId = sessionStorage.getItem("guestId");
    if (!sessionId || !guestId) return;

    sessionStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        sessionId,
        guestId,
        items: state.items,
        orderInstructions: state.orderInstructions,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
};

const initialState = loadInitialCart();

const cartSlice = createSlice({
  name: "cart",
  initialState,

  reducers: {
    addToCart: {
      reducer: (state, action) => {
        const item = action.payload;

        const existingItem = state.items.find(
          (cartItem) =>
            cartItem.menuItemId === item.menuItemId &&
            JSON.stringify(cartItem.customization) ===
              JSON.stringify(item.customization) &&
            cartItem.instructions === item.instructions
        );

        if (existingItem) {
          existingItem.quantity = Math.min(
            20,
            existingItem.quantity + item.quantity
          );
        } else {
          state.items.push(item);
        }

        saveCartToStorage(state);
      },

      prepare: (item) => ({
        payload: {
          ...item,
          cartItemId: crypto.randomUUID(),
          quantity: item.quantity
            ? Math.min(20, Math.max(1, Number(item.quantity)))
            : 1,
          customization: [...(item.customization || [])].sort((a, b) =>
            String(a.optionId).localeCompare(String(b.optionId))
          ),
          instructions: item.instructions || "",
        },
      }),
    },

    increaseQuantity: (state, action) => {
      const item = state.items.find(
        (cartItem) => cartItem.cartItemId === action.payload
      );

      if (item && item.quantity < 20) {
        item.quantity += 1;
        saveCartToStorage(state);
      }
    },

    decreaseQuantity: (state, action) => {
      const item = state.items.find(
        (cartItem) => cartItem.cartItemId === action.payload
      );

      if (item && item.quantity > 1) {
        item.quantity -= 1;
      } else {
        state.items = state.items.filter(
          (cartItem) => cartItem.cartItemId !== action.payload
        );
      }

      saveCartToStorage(state);
    },

    removeFromCart: (state, action) => {
      state.items = state.items.filter(
        (cartItem) => cartItem.cartItemId !== action.payload
      );
      saveCartToStorage(state);
    },

    setOrderInstructions: (state, action) => {
      state.orderInstructions = action.payload;
      saveCartToStorage(state);
    },

    clearCart: (state) => {
      state.items = [];
      state.orderInstructions = "";
      try {
        sessionStorage.removeItem(CART_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    },
  },
});

export const {
  addToCart,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
  setOrderInstructions,
  clearCart,
} = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;

export const selectCartCount = (state) =>
  state.cart.items.reduce((total, item) => total + item.quantity, 0);

export const selectCartSubtotal = (state) =>
  state.cart.items.reduce((total, item) => {
    const addonPrice = item.customization.reduce(
      (sum, addon) => sum + Number(addon.price),
      0
    );

    return total + (Number(item.unitPrice) + addonPrice) * item.quantity;
  }, 0);

export default cartSlice.reducer;
