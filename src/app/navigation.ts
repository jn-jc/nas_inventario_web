import { BadgeDollarSign, Building2, Boxes, FolderKanban, LayoutDashboard, Package, Truck, UserRound } from "lucide-react";

export const navigation = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Productos", icon: Package },
  { id: "categories", label: "Categorías", icon: FolderKanban },
  { id: "movements", label: "Movimientos", icon: Boxes },
  { id: "expenses", label: "Gastos", icon: BadgeDollarSign },
  { id: "suppliers", label: "Proveedores", icon: Truck },
  { id: "stores", label: "Tiendas", icon: Building2 },
  { id: "users", label: "Usuarios", icon: UserRound },
] as const;
