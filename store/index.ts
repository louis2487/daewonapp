import { configureStore } from "@reduxjs/toolkit";
import auth from "./authSlice";
import location from "./LocationSlice";
import region from "./regionSlice";
export const store = configureStore({
  reducer: { auth, location, region,},
  
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
