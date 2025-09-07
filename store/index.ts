import { configureStore } from "@reduxjs/toolkit";
import auth from "./authSlice";
import location from "./LocationSlice";

export const store = configureStore({
  reducer: { auth, location },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
