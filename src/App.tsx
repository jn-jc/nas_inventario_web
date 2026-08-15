import { FormEvent, useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Building2,
  ChevronRight,
  CircleAlert,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Truck,
  UserRound,
  X,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
type Product = {
  id: number;
  sku: string;
  name: string;
  category: string;
  brandName?: string;
  costPrice: string | number;
  salePrice: string | number;
  currentStock: number;
  minStock: number;
  isActive: boolean;
  supplierId?: number | null;
  supplier?: { name: string };
  storeId: number;
  store?: { name: string };
};
type Movement = {
  id: number;
  type: "IN" | "OUT";
  reason: string;
  quantity: number;
  createdAt: string;
  product: { name: string; sku: string };
};
type Store = {
  id: number;
  name: string;
  niche: string;
  isActive: boolean;
  _count?: { products: number };
};
type User = {
  id: number;
  email: string;
  name: string;
  createdAt: string;
};
type Stats = {
  inventoryValue: number;
  inventoryTotal: number;
  inventoryByStore: { storeId: number; name: string; value: number }[];
  lowStock: Product[];
  today: { entries: number; exits: number; movements: number };
};

async function api(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem("inventory-token");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "No se pudo completar la operación");
  }
  return response.json();
}
const formatMoney = (value: string | number | null | undefined) =>
  `$${new Intl.NumberFormat("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0)}`;
const parseMoney = (value: string | number) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  let raw = value.replace(/[$\s]/g, "").trim();
  if (!raw) return null;
  if (raw.includes(",")) {
    raw = raw.replace(/\./g, "").replace(",", ".");
  } else if ((raw.match(/\./g) || []).length > 1) {
    const parts = raw.split(".");
    raw = parts.slice(0, -1).join("") + "." + parts[parts.length - 1];
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};
function useActiveStoreId() {
  const [storeId, setStoreId] = useState<number | undefined>(() => {
    const value = Number(localStorage.getItem("inventory-store"));
    return value || undefined;
  });
  useEffect(() => {
    const update = () => {
      const value = Number(localStorage.getItem("inventory-store"));
      setStoreId(value || undefined);
    };
    window.addEventListener("inventory-store-change", update);
    return () => window.removeEventListener("inventory-store-change", update);
  }, []);
  return storeId;
}

function Login({ onLogin }: { onLogin: (data: any) => void }) {
  const [email, setEmail] = useState("admin@inventario.local");
  const [password, setPassword] = useState("admin1234");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("inventory-token", data.accessToken);
      localStorage.setItem("inventory-user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-mark">
        <span>i</span>
        <div>
          <b>inventario</b>
          <small>control diario</small>
        </div>
      </div>
      <section className="login-panel">
        <div className="login-copy">
          <p className="eyebrow">ACCESO ADMINISTRADOR</p>
          <h1>
            Que nada falte
            <br />
            <em>en el anaquel.</em>
          </h1>
          <p>
            Registra entradas, salidas y decisiones de compra desde un solo
            lugar.
          </p>
          <div className="login-shelf">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
        <form onSubmit={submit} className="login-form">
          <label>
            Correo electrónico
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && (
            <div className="form-error">
              <CircleAlert size={16} />
              {error}
            </div>
          )}
          <button className="button primary wide" disabled={busy}>
            {busy ? "Entrando..." : "Entrar al inventario"}
            <ChevronRight size={17} />
          </button>
        </form>
      </section>
      <p className="login-foot">Panel privado · Solo administradores</p>
    </main>
  );
}

const nav = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Productos", icon: Package },
  { id: "movements", label: "Movimientos", icon: Boxes },
  { id: "suppliers", label: "Proveedores", icon: Truck },
  { id: "stores", label: "Tiendas", icon: Building2 },
  { id: "users", label: "Usuarios", icon: UserRound },
];
const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
function App() {
  const [user, setUser] = useState<any>(null);
  const [page, setPage] = useState("dashboard");
  const [mobileNav, setMobileNav] = useState(false);
  const [stores, setStores] = useState<Store[]>([]);
  const [storeId, setStoreId] = useState<number | null>(null);
  const loadStores = () =>
    api("/stores").then((items: Store[]) => {
      setStores(items);
      const saved = Number(localStorage.getItem("inventory-store"));
      const current = storeId;
      const next = current && items.some((store) => store.id === current)
        ? current
        : items.some((store) => store.id === saved) ? saved : items[0]?.id || null;
      setStoreId(next);
      if (next) localStorage.setItem("inventory-store", String(next));
      window.dispatchEvent(new Event("inventory-store-change"));
    });
  useEffect(() => {
    if (localStorage.getItem("inventory-token")) {
      try {
        setUser(JSON.parse(localStorage.getItem("inventory-user") || "{}"));
      } catch {
        setUser({ name: "Administrador" });
      }
    }
  }, []);
  useEffect(() => {
    if (user) loadStores();
  }, [user]);
  if (!user) return <Login onLogin={setUser} />;
  const userName = user.name || "Administrador";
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
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={page === item.id ? "nav-item active" : "nav-item"}
                key={item.id}
                onClick={() => {
                  setPage(item.id);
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
               localStorage.removeItem("inventory-token");
               localStorage.removeItem("inventory-user");
               setUser(null);
            }}
          >
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="icon-button menu-button"
            onClick={() => setMobileNav(true)}
          >
            <Menu size={21} />
          </button>
          <span className="crumb">
            Inventario <b>/</b> {nav.find((n) => n.id === page)?.label}
          </span>
          <div className="top-admin">
            <span>{userInitials}</span> {userName}
          </div>
        </header>
        <div className="content">
          {page === "dashboard" && <Dashboard onNavigate={setPage} />}{" "}
          {page === "products" && <Products />}{" "}
          {page === "movements" && <Movements />}{" "}
           {page === "suppliers" && <Suppliers />}
            {page === "stores" && <Stores onChanged={loadStores} />}
            {page === "users" && <Users />}
        </div>
      </div>
    </div>
  );
}

function Dashboard({ onNavigate }: { onNavigate: (p: string) => void }) {
  const storeId = useActiveStoreId();
  const [data, setData] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<Movement[]>([]);
  const [inventoryTab, setInventoryTab] = useState<string | number>("all");
  useEffect(() => {
    const query = storeId ? `?storeId=${storeId}` : "";
    Promise.all([api(`/dashboard${query}`), api(`/movements${query}`)])
      .then(([s, m]) => {
        setData(s);
        setRecent(m.slice(0, 5));
      })
      .catch(console.error);
  }, [storeId]);
  if (!data) return <Loading />;
  const selectedStore = data.inventoryByStore.find((store) => store.storeId === inventoryTab);
  const selectedInventory = inventoryTab === "all"
    ? { value: data.inventoryTotal, label: "todas las tiendas" }
    : { value: selectedStore?.value || 0, label: selectedStore?.name || "tienda seleccionada" };
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">
            {new Date().toLocaleDateString("es-MX", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h1>Esto necesita atención hoy.</h1>
        </div>
        <button
          className="button primary"
          onClick={() => onNavigate("movements")}
        >
          <Plus size={17} /> Registrar movimiento
        </button>
      </div>
      <div className="metric-grid">
        <div className="metric inventory-metric">
          <p>Valor en inventario</p>
          <div className="inventory-tabs" role="tablist" aria-label="Valor por tienda">
            <button
              role="tab"
              aria-selected={inventoryTab === "all"}
              className={inventoryTab === "all" ? "active" : ""}
              onClick={() => setInventoryTab("all")}
            >
              Todas
            </button>
            {data.inventoryByStore.map((store) => (
              <button
                key={store.storeId}
                role="tab"
                aria-selected={inventoryTab === store.storeId}
                className={inventoryTab === store.storeId ? "active" : ""}
                onClick={() => setInventoryTab(store.storeId)}
              >
                {store.name}
              </button>
            ))}
          </div>
          <strong>{formatMoney(selectedInventory.value)}</strong>
          <small>costo acumulado · {selectedInventory.label}</small>
        </div>
        <Metric
          label="Movimientos de hoy"
          value={data.today.movements.toString()}
          note={
            <>
              <span className="sun-text">{data.today.entries} entradas</span>
              <span className="dot">·</span>
              <span className="coral-text">{data.today.exits} salidas</span>
            </>
          }
        />
      </div>
      <section className="shelf-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RIEL DE ANAQUEL</p>
            <h2>{data.lowStock.length} productos bajo mínimo</h2>
          </div>
          <button
            className="text-button"
            onClick={() => onNavigate("products")}
          >
            Ver catálogo <ChevronRight size={15} />
          </button>
        </div>
        {data.lowStock.length ? (
          <div className="shelf-grid">
            {data.lowStock.slice(0, 6).map((p) => (
              <Shelf key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <Empty
            title="Todo en orden"
            text="No hay productos por debajo del stock mínimo."
          />
        )}
      </section>
      <section className="activity">
        <div className="section-heading">
          <div>
            <p className="eyebrow">REGISTRO</p>
            <h2>Actividad reciente</h2>
          </div>
          <button
            className="text-button"
            onClick={() => onNavigate("movements")}
          >
            Ver todo <ChevronRight size={15} />
          </button>
        </div>
        {recent.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Movimiento</th>
                  <th>Producto</th>
                  <th className="right">Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((m) => (
                  <tr key={m.id}>
                    <td className="mono">
                      {new Date(m.createdAt).toLocaleTimeString("es-MX", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td>
                      <span
                        className={
                          m.type === "IN" ? "movement in" : "movement out"
                        }
                      >
                        {m.type === "IN" ? (
                          <ArrowDownToLine size={14} />
                        ) : (
                          <ArrowUpFromLine size={14} />
                        )}{" "}
                        {m.reason}
                      </span>
                    </td>
                    <td>
                      {m.product.name}
                      <small className="subline">{m.product.sku}</small>
                    </td>
                    <td className="right mono">
                      {m.type === "IN" ? "+" : "-"}
                      {m.quantity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Todavía no hay actividad"
            text="Los movimientos registrados aparecerán aquí."
          />
        )}
      </section>
    </>
  );
}
function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: any;
}) {
  return (
    <div className="metric">
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
function MoneyInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | number;
  onChange: (value: string | number) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [display, setDisplay] = useState(formatMoney(value));
  useEffect(() => {
    if (!focused) setDisplay(formatMoney(value));
  }, [value, focused]);
  return (
    <label>
      {label}
      <input
        type="text"
        inputMode="decimal"
        value={display}
        onFocus={() => {
          setFocused(true);
          setDisplay(parseMoney(value)?.toString() || "");
        }}
        onChange={(e) => setDisplay(e.target.value)}
        onBlur={() => {
          const parsed = parseMoney(display);
          setFocused(false);
          setDisplay(parsed === null ? "" : formatMoney(parsed));
          onChange(parsed === null ? "" : parsed);
        }}
      />
    </label>
  );
}
function Shelf({ product }: { product: Product }) {
  const slots = Math.max(product.minStock, product.currentStock, 4);
  return (
    <div className="shelf-card">
      <div className="shelf-label">
        <span>{product.category}</span>
        <b>{product.name}</b>
        <small>{product.sku}</small>
      </div>
      <div className="shelf-blocks">
        {Array.from({ length: Math.min(slots, 8) }, (_, i) => (
          <i key={i} className={i < product.currentStock ? "filled" : ""} />
        ))}
      </div>
      <div className="shelf-count">
        <b>{product.currentStock}</b>
        <span>quedan · mínimo {product.minStock}</span>
      </div>
    </div>
  );
}

function Products() {
  const storeId = useActiveStoreId();
  const [items, setItems] = useState<Product[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const load = () =>
    api(`/products?search=${encodeURIComponent(search)}${storeId ? `&storeId=${storeId}` : ""}`)
      .then(setItems)
      .finally(() => setLoading(false));
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [search, storeId]);
  useEffect(() => {
    api("/stores").then(setStores).catch(() => setStores([]));
  }, []);
  async function remove(product: Product) {
    if (
      !window.confirm(
        `¿Eliminar ${product.name}? El producto quedará inactivo y conservará su historial.`,
      )
    )
      return;
    try {
      await api(`/products/${product.id}`, { method: "DELETE" });
      load();
    } catch (err: any) {
      window.alert(err.message);
    }
  }
  return (
    <>
      <PageTitle
        title="Productos"
        eyebrow="CATÁLOGO BASE"
        action={
          <button
            className="button primary"
            onClick={() =>
              setSelected({
                id: 0,
                sku: "",
                name: "",
                category: "",
                brandName: "",
                costPrice: 0,
                salePrice: 0,
                currentStock: 0,
                 minStock: 0,
                 isActive: true,
                 storeId: storeId || 0,
               })
            }
          >
            <Plus size={17} /> Nuevo producto
          </button>
        }
      />
      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            placeholder="Buscar por nombre, SKU o categoría"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <label className="store-selector">
          <Building2 size={15} />
          <span>Tienda</span>
          <select
            value={storeId || ""}
            onChange={(event) => {
              const next = Number(event.target.value);
              localStorage.setItem("inventory-store", String(next));
              window.dispatchEvent(new Event("inventory-store-change"));
            }}
          >
            {stores.map((store) => (
              <option key={store.id} value={store.id}>{store.name}</option>
            ))}
          </select>
        </label>
        <span className="result-count">{items.length} productos activos</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Proveedor</th>
              <th>Stock</th>
              <th>Precio costo</th>
              <th>Precio venta</th>
              <th>Margen</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>
                  <Loading />
                </td>
              </tr>
            ) : (
              items.map((p) => {
                const cost = Number(p.costPrice);
                const sale = Number(p.salePrice);
                const margin = cost > 0 ? ((sale - cost) / cost) * 100 : 0;
                return (
                  <tr key={p.id}>
                    <td>
                      <b>{p.name}</b>
                      <small className="subline mono">{p.sku}</small>
                    </td>
                    <td>{p.category}</td>
                    <td>{p.supplier?.name || "Sin proveedor"}</td>
                    <td>
                      <span
                        className={
                          p.currentStock <= p.minStock ? "stock low" : "stock"
                        }
                      >
                        {p.currentStock}
                      </span>
                      <small className="subline">mín. {p.minStock}</small>
                    </td>
                    <td className="mono">{formatMoney(cost)}</td>
                    <td className="mono">{formatMoney(sale)}</td>
                    <td
                      className={
                        margin > 0 ? "mono margin-positive" : "mono margin-zero"
                      }
                    >
                      {margin.toFixed(1)}%
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="table-action"
                          onClick={() => setSelected(p)}
                        >
                          <Pencil size={13} /> Editar
                        </button>
                        <button
                          className="table-action danger"
                          onClick={() => remove(p)}
                        >
                          <Trash2 size={13} /> Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {selected && (
        <ProductModal
          product={selected.id ? selected : undefined}
          close={() => setSelected(null)}
          done={() => {
            setSelected(null);
            load();
          }}
        />
      )}
    </>
  );
}
function Movements() {
  const storeId = useActiveStoreId();
  const [items, setItems] = useState<Movement[]>([]);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const load = () =>
    api(`/movements?type=${type}&from=${from}&to=${to}${storeId ? `&storeId=${storeId}` : ""}`).then(setItems);
  useEffect(() => {
    load();
  }, [type, from, to, storeId]);
  return (
    <>
      <PageTitle
        title="Movimientos"
        eyebrow="ENTRADAS Y SALIDAS"
        action={
          <button className="button primary" onClick={() => setOpen(true)}>
            <Plus size={17} /> Registrar movimiento
          </button>
        }
      />
      <div className="filter-row">
        <button
          className={type === "" ? "filter active" : "filter"}
          onClick={() => setType("")}
        >
          Todos
        </button>
        <button
          className={type === "IN" ? "filter active" : "filter"}
          onClick={() => setType("IN")}
        >
          Entradas
        </button>
        <button
          className={type === "OUT" ? "filter active" : "filter"}
          onClick={() => setType("OUT")}
        >
          Salidas
        </button>
        <label className="date-filter">
          Desde
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="date-filter">
          Hasta
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Producto</th>
              <th>Motivo</th>
              <th className="right">Cantidad</th>
            </tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id}>
                <td className="mono">
                  {new Date(m.createdAt).toLocaleString("es-MX", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </td>
                <td>
                  <span
                    className={m.type === "IN" ? "movement in" : "movement out"}
                  >
                    {m.type === "IN" ? "Entrada" : "Salida"}
                  </span>
                </td>
                <td>
                  <b>{m.product.name}</b>
                  <small className="subline mono">{m.product.sku}</small>
                </td>
                <td>{reasonName(m.reason)}</td>
                <td className="right mono">
                  {m.type === "IN" ? "+" : "-"}
                  {m.quantity}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && (
        <MovementModal
          close={() => setOpen(false)}
          done={() => {
            setOpen(false);
            load();
          }}
        />
      )}
    </>
  );
}
const reasonName = (r: string) =>
  (
    ({
      PURCHASE: "Compra",
      SALE: "Venta",
      DAMAGE: "Daño",
      ADJUSTMENT: "Ajuste",
      INTERNAL_USE: "Uso interno",
    }) as any
  )[r] || r;
function Suppliers() {
  const [items, setItems] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const load = () => api("/suppliers").then(setItems);
  useEffect(() => {
    load();
  }, []);
  async function remove(s: any) {
    if (
      !window.confirm(
        `¿Eliminar ${s.name}? Sus productos quedarán sin proveedor.`,
      )
    )
      return;
    try {
      await api(`/suppliers/${s.id}`, { method: "DELETE" });
      load();
    } catch (err: any) {
      window.alert(err.message);
    }
  }
  return (
    <>
      <PageTitle
        title="Proveedores"
        eyebrow="RED DE ABASTECIMIENTO"
        action={
          <button
            className="button primary"
            onClick={() =>
              setSelected({
                id: 0,
                name: "",
                contactPerson: "",
                phone: "",
                email: "",
              })
            }
          >
            <Plus size={17} /> Nuevo proveedor
          </button>
        }
      />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Proveedor</th>
              <th>Contacto</th>
              <th>Teléfono</th>
              <th>Correo</th>
              <th>Productos</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id}>
                <td>
                  <b>{s.name}</b>
                </td>
                <td>{s.contactPerson || "—"}</td>
                <td>{s.phone || "—"}</td>
                <td>{s.email || "—"}</td>
                <td className="mono">{s._count.products}</td>
                <td>
                  <div className="row-actions">
                    <button
                      className="table-action"
                      onClick={() => setSelected(s)}
                    >
                      <Pencil size={13} /> Editar
                    </button>
                    <button
                      className="table-action danger"
                      onClick={() => remove(s)}
                    >
                      <Trash2 size={13} /> Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <SupplierModal
          supplier={selected.id ? selected : undefined}
          close={() => setSelected(null)}
          done={() => {
            setSelected(null);
            load();
          }}
        />
      )}
    </>
  );
}
function Stores({ onChanged }: { onChanged: () => void }) {
  const [items, setItems] = useState<Store[]>([]);
  const [selected, setSelected] = useState<Store | null>(null);
  const load = () => api("/stores").then(setItems);
  useEffect(() => { load(); }, []);

  async function remove(store: Store) {
    if (!window.confirm(`¿Eliminar ${store.name}?`)) return;
    try {
      await api(`/stores/${store.id}`, { method: "DELETE" });
      load();
      onChanged();
    } catch (err: any) {
      window.alert(err.message);
    }
  }

  return (
    <>
      <PageTitle
        title="Tiendas"
        eyebrow="CANALES DE VENTA"
        action={
          <button className="button primary" onClick={() => setSelected({ id: 0, name: "", niche: "", isActive: true })}>
            <Plus size={17} /> Nueva tienda
          </button>
        }
      />
      <div className="table-wrap">
        <table>
          <thead><tr><th>Tienda</th><th>Nicho</th><th>Productos</th><th>Acciones</th></tr></thead>
          <tbody>
            {items.map((store) => (
              <tr key={store.id}>
                <td><b>{store.name}</b></td>
                <td>{store.niche}</td>
                <td className="mono">{store._count?.products || 0}</td>
                <td>
                  <div className="row-actions">
                    <button className="table-action" onClick={() => setSelected(store)}><Pencil size={13} /> Editar</button>
                    <button className="table-action danger" onClick={() => remove(store)}><Trash2 size={13} /> Eliminar</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <Empty title="No hay tiendas" text="Crea la primera tienda para comenzar." />}
      </div>
      {selected && <StoreModal store={selected.id ? selected : undefined} close={() => setSelected(null)} done={() => { setSelected(null); load(); onChanged(); }} />}
    </>
  );
}
function StoreModal({ store, close, done }: { store?: Store; close: () => void; done: () => void }) {
  const [form, setForm] = useState({ name: store?.name || "", niche: store?.niche || "" });
  const [error, setError] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api(store ? `/stores/${store.id}` : "/stores", { method: store ? "PATCH" : "POST", body: JSON.stringify(form) });
      done();
    } catch (err: any) { setError(err.message); }
  }
  return (
    <Modal title={store ? "Editar tienda" : "Nueva tienda"} close={close}>
      <form onSubmit={save} className="modal-form">
        <label>Nombre<input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Nicho<input required minLength={2} placeholder="Ej. hogar, tecnología, alimentos" value={form.niche} onChange={(e) => setForm({ ...form, niche: e.target.value })} /></label>
        {error && <div className="form-error">{error}</div>}
        <ModalActions close={close} />
      </form>
    </Modal>
  );
}
function Users() {
  const [items, setItems] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<User | null>(null);
  const load = () =>
    api(`/users?search=${encodeURIComponent(search)}`).then(setItems);
  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [search]);

  async function remove(user: User) {
    if (!window.confirm(`¿Eliminar a ${user.name}? El usuario quedará inactivo.`)) return;
    try {
      await api(`/users/${user.id}`, { method: "DELETE" });
      load();
    } catch (err: any) {
      window.alert(err.message);
    }
  }

  return (
    <>
      <PageTitle
        title="Usuarios"
        eyebrow="ACCESOS DEL SISTEMA"
        action={
          <button
            className="button primary"
            onClick={() => setSelected({ id: 0, name: "", email: "", createdAt: "" })}
          >
            <Plus size={17} /> Nuevo usuario
          </button>
        }
      />
      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            placeholder="Buscar por nombre o correo"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="result-count">{items.length} usuarios activos</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Correo</th>
              <th>Alta</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map((user) => (
              <tr key={user.id}>
                <td><b>{user.name}</b></td>
                <td>{user.email}</td>
                <td className="mono">
                  {new Date(user.createdAt).toLocaleDateString("es-MX")}
                </td>
                <td>
                  <div className="row-actions">
                    <button className="table-action" onClick={() => setSelected(user)}>
                      <Pencil size={13} /> Editar
                    </button>
                    <button className="table-action danger" onClick={() => remove(user)}>
                      <Trash2 size={13} /> Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <Empty title="No hay usuarios" text="Crea el primer usuario del sistema." />}
      </div>
      {selected && (
        <UserModal
          user={selected.id ? selected : undefined}
          close={() => setSelected(null)}
          done={() => {
            setSelected(null);
            load();
          }}
        />
      )}
    </>
  );
}
function PageTitle({
  title,
  eyebrow,
  action,
}: {
  title: string;
  eyebrow: string;
  action: any;
}) {
  return (
    <div className="page-head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      {action}
    </div>
  );
}
function Loading() {
  return <div className="loading">Cargando...</div>;
}
function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty">
      <b>{title}</b>
      <span>{text}</span>
    </div>
  );
}
function ProductModal({
  product,
  close,
  done,
}: {
  product?: Product;
  close: () => void;
  done: () => void;
}) {
  const activeStoreId = useActiveStoreId();
  const [form, setForm] = useState<any>(
    product || {
      sku: "",
      name: "",
      category: "",
      brandName: "",
      costPrice: 0,
      salePrice: 0,
      currentStock: 0,
      minStock: 0,
      supplierId: "",
      storeId: activeStoreId || "",
    },
  );
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api("/suppliers")
      .then(setSuppliers)
      .catch(() => setSuppliers([]));
    api("/stores").then(setStores).catch(() => setStores([]));
  }, []);
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      const body = {
        sku: form.sku,
        name: form.name,
        category: form.category,
        brandName: form.brandName || undefined,
        costPrice: parseMoney(form.costPrice),
        salePrice: parseMoney(form.salePrice),
        currentStock: +form.currentStock,
        minStock: +form.minStock,
        supplierId: form.supplierId ? +form.supplierId : null,
        storeId: +form.storeId,
      };
      if (!body.storeId) throw new Error("Selecciona una tienda");
      if (body.costPrice === null || body.salePrice === null) {
        throw new Error("Escribe un costo y un precio de venta válidos");
      }
      await api(product ? `/products/${product.id}` : "/products", {
        method: product ? "PATCH" : "POST",
        body: JSON.stringify(body),
      });
      done();
    } catch (err: any) {
      setError(err.message);
    }
  }
  return (
    <Modal title={product ? "Editar producto" : "Nuevo producto"} close={close}>
      <form onSubmit={save} className="modal-form">
        <div className="form-grid">
          <label>
            SKU
            <input
              required
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
            />
          </label>
          <label>
            Nombre
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            Categoría
            <input
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </label>
          <label>
            Marca
            <input
              value={form.brandName || ""}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
            />
          </label>
          <label>
            Proveedor
            <select
              value={form.supplierId || ""}
              onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
            >
              <option value="">Sin proveedor</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tienda
            <select
              required
              value={form.storeId || ""}
              onChange={(e) => setForm({ ...form, storeId: e.target.value })}
            >
              <option value="">Selecciona una tienda</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
            </select>
          </label>
          <MoneyInput
            label="Costo"
            value={form.costPrice}
            onChange={(value) => setForm({ ...form, costPrice: value })}
          />
          <MoneyInput
            label="Precio de venta"
            value={form.salePrice}
            onChange={(value) => setForm({ ...form, salePrice: value })}
          />
          <label>
            Stock actual
            <input
              type="number"
              min="0"
              step="1"
              value={form.currentStock}
              onChange={(e) =>
                setForm({ ...form, currentStock: e.target.value })
              }
            />
          </label>
          <label>
            Stock mínimo
            <input
              type="number"
              min="0"
              step="1"
              value={form.minStock}
              onChange={(e) => setForm({ ...form, minStock: e.target.value })}
            />
          </label>
        </div>
        {error && <div className="form-error">{error}</div>}
        <ModalActions close={close} />
      </form>
    </Modal>
  );
}
function MovementModal({
  close,
  done,
}: {
  close: () => void;
  done: () => void;
}) {
  const storeId = useActiveStoreId();
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<any>({
    productId: "",
    type: "IN",
    reason: "PURCHASE",
    quantity: 1,
    notes: "",
  });
  const [error, setError] = useState("");
  useEffect(() => {
    api(`/products?storeId=${storeId || ""}`).then(setProducts);
  }, [storeId]);
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/movements", {
        method: "POST",
        body: JSON.stringify({
          ...form,
           productId: +form.productId,
           storeId,
           quantity: +form.quantity,
        }),
      });
      done();
    } catch (err: any) {
      setError(err.message);
    }
  }
  return (
    <Modal title="Registrar movimiento" close={close}>
      <form onSubmit={save} className="modal-form">
        <label>
          Producto
          <select
            required
            value={form.productId}
            onChange={(e) => setForm({ ...form, productId: e.target.value })}
          >
            <option value="">Selecciona un producto</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.currentStock} disponibles
              </option>
            ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Tipo
            <select
              value={form.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  type: e.target.value,
                  reason: e.target.value === "IN" ? "PURCHASE" : "SALE",
                })
              }
            >
              <option value="IN">Entrada</option>
              <option value="OUT">Salida</option>
            </select>
          </label>
          <label>
            Motivo
            <select
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            >
              {form.type === "IN" ? (
                <option value="PURCHASE">Compra</option>
              ) : (
                <>
                  <option value="SALE">Venta</option>
                  <option value="DAMAGE">Daño</option>
                  <option value="ADJUSTMENT">Ajuste</option>
                  <option value="INTERNAL_USE">Uso interno</option>
                </>
              )}
            </select>
          </label>
        </div>
        <label>
          Cantidad
          <input
            type="number"
            min="1"
            step="1"
            required
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />
        </label>
        <label>
          Nota <span className="optional">opcional</span>
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </label>
        {error && <div className="form-error">{error}</div>}
        <ModalActions close={close} />
      </form>
    </Modal>
  );
}
function SupplierModal({
  supplier,
  close,
  done,
}: {
  supplier?: any;
  close: () => void;
  done: () => void;
}) {
  const [form, setForm] = useState<any>(
    supplier || { name: "", contactPerson: "", phone: "", email: "" },
  );
  const [error, setError] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api(supplier ? `/suppliers/${supplier.id}` : "/suppliers", {
        method: supplier ? "PATCH" : "POST",
        body: JSON.stringify({
          name: form.name,
          contactPerson: form.contactPerson || undefined,
          phone: form.phone || undefined,
          email: form.email || undefined,
        }),
      });
      done();
    } catch (err: any) {
      setError(err.message);
    }
  }
  return (
    <Modal
      title={supplier ? "Editar proveedor" : "Nuevo proveedor"}
      close={close}
    >
      <form onSubmit={save} className="modal-form">
        <label>
          Nombre
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label>
          Persona de contacto
          <input
            value={form.contactPerson || ""}
            onChange={(e) =>
              setForm({ ...form, contactPerson: e.target.value })
            }
          />
        </label>
        <div className="form-grid">
          <label>
            Teléfono
            <input
              value={form.phone || ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label>
            Correo
            <input
              type="email"
              value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
        </div>
        {error && <div className="form-error">{error}</div>}
        <ModalActions close={close} />
      </form>
    </Modal>
  );
}
function UserModal({
  user,
  close,
  done,
}: {
  user?: User;
  close: () => void;
  done: () => void;
}) {
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    password: "",
  });
  const [error, setError] = useState("");

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (!user && form.password.length < 8) {
        throw new Error("La contraseña debe tener al menos 8 caracteres");
      }
      const body: { name: string; email: string; password?: string } = {
        name: form.name,
        email: form.email,
      };
      if (form.password) body.password = form.password;
      await api(user ? `/users/${user.id}` : "/users", {
        method: user ? "PATCH" : "POST",
        body: JSON.stringify(body),
      });
      done();
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <Modal title={user ? "Editar usuario" : "Nuevo usuario"} close={close}>
      <form onSubmit={save} className="modal-form">
        <label>
          Nombre
          <input
            required
            minLength={2}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label>
          Correo electrónico
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label>
          Contraseña <span className="optional">{user ? "dejar vacía para conservarla" : "mínimo 8 caracteres"}</span>
          <input
            required={!user}
            minLength={8}
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        {error && <div className="form-error">{error}</div>}
        <ModalActions close={close} />
      </form>
    </Modal>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: any;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.currentTarget === e.target && close()}
    >
      <section className="modal">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-button" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
function ModalActions({ close }: { close: () => void }) {
  return (
    <div className="modal-actions">
      <button type="button" className="button" onClick={close}>
        Cancelar
      </button>
      <button className="button primary" type="submit">
        Guardar
      </button>
    </div>
  );
}
export default App;
