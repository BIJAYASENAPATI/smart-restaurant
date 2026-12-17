import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  guestToken: sessionStorage.getItem("guestToken"),
  sessionId: sessionStorage.getItem("sessionId"),
  guestId: sessionStorage.getItem("guestId"),
  guestName: sessionStorage.getItem("guestName"),
  tableNumber: sessionStorage.getItem("tableNumber"),
};

const sessionSlice = createSlice({
  name: "session",
  initialState,

  reducers: {
    setSession: (state, action) => {
      Object.assign(state, action.payload);
    },

    clearSession: () => ({
      guestToken: null,
      sessionId: null,
      guestId: null,
      guestName: null,
      tableNumber: null,
    }),
  },
});

export const { setSession, clearSession } = sessionSlice.actions;

export default sessionSlice.reducer;
