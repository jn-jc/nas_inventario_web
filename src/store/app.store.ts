import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "../shared/types";
import { storage } from "../utils/storage";

export type SessionUser = Pick<User, "id" | "email" | "name" | "role">;

type AppState = {
  user: SessionUser | null;
  activeStoreId: number | null;
  currentPage: string;
  mobileNav: boolean;
  setUser: (user: SessionUser | null) => void;
  clearSession: () => void;
  setActiveStoreId: (storeId: number | null) => void;
  setCurrentPage: (page: string) => void;
  setMobileNav: (open: boolean) => void;
};

function getLegacyUser(): SessionUser | null {
  try {
    const value = storage.getLegacyUser();
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

const legacyUser = getLegacyUser();
const legacyStoreId = storage.getLegacyStoreId() ?? null;

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: legacyUser,
      activeStoreId: legacyStoreId,
      currentPage: "dashboard",
      mobileNav: false,
      setUser: (user) => set({ user }),
      clearSession: () => set({ user: null, mobileNav: false }),
      setActiveStoreId: (activeStoreId) => set({ activeStoreId }),
      setCurrentPage: (currentPage) => set({ currentPage, mobileNav: false }),
      setMobileNav: (mobileNav) => set({ mobileNav }),
    }),
    {
      name: "inventory-app-state",
      partialize: (state) => ({
        user: state.user,
        activeStoreId: state.activeStoreId,
      }),
      onRehydrateStorage: () => {
        storage.clearLegacyState();
      },
    },
  ),
);
