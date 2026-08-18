const USER_KEY = "inventory-user";
const STORE_KEY = "inventory-store";
const LEGACY_TOKEN_KEY = "inventory-token";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage may be disabled in private browsing or restricted environments.
  }
}

function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore unavailable storage during logout.
  }
}

export const storage = {
  getLegacyUser: () => read(USER_KEY),
  getLegacyStoreId: () => {
    const value = Number(read(STORE_KEY));
    return value || undefined;
  },
  clearLegacyState: () => {
    remove(LEGACY_TOKEN_KEY);
    remove(USER_KEY);
    remove(STORE_KEY);
  },
};
