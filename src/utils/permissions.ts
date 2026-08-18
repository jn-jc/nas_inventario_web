import { useAppStore } from '../store/app.store';

export type UserRole = 'ADMIN' | 'VIEWER';

export function getCurrentUserRole(): UserRole {
  return useAppStore.getState().user?.role === 'VIEWER' ? 'VIEWER' : 'ADMIN';
}

export function isAdmin() {
  return getCurrentUserRole() === 'ADMIN';
}
