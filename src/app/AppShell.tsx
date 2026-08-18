import { useEffect } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { api } from "../shared/api/client";
import { useAppStore } from "../store/app.store";
import type { Store } from "../shared/types";
import { navigation } from "./navigation";
import { Login } from "../modules/auth/Login";
import { Dashboard } from "../modules/dashboard/Dashboard";
import { Products } from "../modules/products/Products";
import { Categories } from "../modules/categories/Categories";
import { Movements } from "../modules/movements/Movements";
import { Expenses } from "../modules/expenses/Expenses";
import { Suppliers } from "../modules/suppliers/Suppliers";
import { Stores } from "../modules/stores/Stores";
import { Users } from "../modules/users/Users";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export default function AppShell() {
  const user = useAppStore((state) => state.user);
  const activeStoreId = useAppStore((state) => state.activeStoreId);
  const page = useAppStore((state) => state.currentPage);
  const mobileNav = useAppStore((state) => state.mobileNav);
  const clearSession = useAppStore((state) => state.clearSession);
  const setActiveStoreId = useAppStore((state) => state.setActiveStoreId);
  const setCurrentPage = useAppStore((state) => state.setCurrentPage);
  const setMobileNav = useAppStore((state) => state.setMobileNav);

  const loadStores = () =>
    api("/stores").then((items: Store[]) => {
      const next =
        activeStoreId && items.some((store) => store.id === activeStoreId)
          ? activeStoreId
          : items[0]?.id || null;
      setActiveStoreId(next);
    });

  useEffect(() => {
    if (user) loadStores();
  }, [user]);

  useEffect(() => {
    if (!mobileNav) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNav(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileNav, setMobileNav]);

  if (!user) return <Login />;

  const userName = user.name || "Administrador";
  const userRole = user.role === "VIEWER" ? "VIEWER" : "ADMIN";
  const visibleNavigation = navigation.filter(
    (item) => item.id !== "users" || userRole === "ADMIN",
  );
  const currentPage =
    page === "users" && userRole !== "ADMIN" ? "dashboard" : page;
  const userInitials = initials(userName) || "AD";
  return (
    <div className="shell">
      <aside className={mobileNav ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <span>i</span>
          <div>
            <b>inventario</b>
            <small>control diario</small>
          </div>
          <button
            className="icon-button close-nav"
            onClick={() => setMobileNav(false)}
          >
            <X size={18} />
          </button>
        </div>
        <nav>
          {visibleNavigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={
                  currentPage === item.id ? "nav-item active" : "nav-item"
                }
                key={item.id}
                onClick={() => {
                  setCurrentPage(item.id);
                  setMobileNav(false);
                }}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="admin-badge">
            <span>{userInitials}</span>
            <div>
              <b>{userName}</b>
              <small>sesión activa</small>
            </div>
          </div>
          <button
            className="logout"
            onClick={() => {
              void api("/auth/logout", { method: "POST" }).catch(
                () => undefined,
              );
              clearSession();
            }}
          >
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>
      {mobileNav && (
        <button
          className="nav-scrim"
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMobileNav(false)}
        />
      )}
      <div className="main">
        <header className="topbar">
          <button
            className="icon-button menu-button"
            type="button"
            aria-label="Abrir menú"
            onClick={() => setMobileNav(true)}
          >
            <Menu size={21} />
          </button>
          <span className="crumb">
            Inventario <b>/</b>{" "}
            {navigation.find((item) => item.id === currentPage)?.label}
          </span>
          <div className="top-admin">
            <span>{userInitials}</span> {userName}
          </div>
        </header>
        <div className="content">
          {currentPage === "dashboard" ? (
            <Dashboard onNavigate={setCurrentPage} />
          ) : currentPage === "products" ? (
            <Products />
          ) : currentPage === "categories" ? (
            <Categories />
          ) : currentPage === "movements" ? (
            <Movements />
          ) : currentPage === "expenses" ? (
            <Expenses />
          ) : currentPage === "suppliers" ? (
            <Suppliers />
          ) : currentPage === "stores" ? (
            <Stores onChanged={loadStores} />
          ) : (
            <Users />
          )}
        </div>
      </div>
    </div>
  );
}
