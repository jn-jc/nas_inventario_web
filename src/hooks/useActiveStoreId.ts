import { useAppStore } from "../store/app.store";

export function useActiveStoreId() {
  return useAppStore((state) => state.activeStoreId) ?? undefined;
}
