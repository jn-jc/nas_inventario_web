import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronRight,
  Plus,
} from "lucide-react";
import { api } from "../../shared/api/client";
import type { Movement, Product, Stats } from "../../shared/types";
import { useActiveStoreId } from "../../hooks/useActiveStoreId";
import { formatMoney } from "../../utils/money";
import { Empty, Loading } from "../../shared/components/Feedback";

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: ReactNode;
}) {
  return (
    <div className="metric">
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
function Shelf({ product }: { product: Product }) {
  const slots = Math.max(product.minStock, product.currentStock, 4);
  return (
    <div className="shelf-card">
      <div className="shelf-label">
         <span>{product.category?.name || "Sin categoría"}</span>
        <b>{product.name}</b>
        <small>{product.sku}</small>
      </div>
      <div className="shelf-blocks">
        {Array.from({ length: Math.min(slots, 8) }, (_, index) => (
          <i
            key={index}
            className={index < product.currentStock ? "filled" : ""}
          />
        ))}
      </div>
      <div className="shelf-count">
        <b>{product.currentStock}</b>
        <span>quedan · mínimo {product.minStock}</span>
      </div>
    </div>
  );
}
export function Dashboard({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  const storeId = useActiveStoreId();
  const [data, setData] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<Movement[]>([]);
  const [inventoryTab, setInventoryTab] = useState<string | number>("all");
  useEffect(() => {
    const query = storeId ? `?storeId=${storeId}` : "";
    Promise.all([api(`/dashboard${query}`), api(`/movements${query}`)])
      .then(([stats, movements]) => {
        setData(stats);
        setRecent(movements.slice(0, 5));
      })
      .catch(console.error);
  }, [storeId]);
  if (!data) return <Loading />;
  const selectedStore = data.inventoryByStore.find(
    (store) => store.storeId === inventoryTab,
  );
  const selectedInventory =
    inventoryTab === "all"
      ? { value: data.inventoryTotal, label: "todas las tiendas" }
      : {
          value: selectedStore?.value || 0,
          label: selectedStore?.name || "tienda seleccionada",
        };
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
          <div
            className="inventory-tabs"
            role="tablist"
            aria-label="Valor por tienda"
          >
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
            {data.lowStock.slice(0, 6).map((product) => (
              <Shelf key={product.id} product={product} />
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
                {recent.map((movement) => (
                  <tr key={movement.id}>
                    <td className="mono">
                      {new Date(movement.createdAt).toLocaleTimeString(
                        "es-MX",
                        { hour: "2-digit", minute: "2-digit" },
                      )}
                    </td>
                    <td>
                      <span
                        className={
                          movement.type === "IN"
                            ? "movement in"
                            : "movement out"
                        }
                      >
                        {movement.type === "IN" ? (
                          <ArrowDownToLine size={14} />
                        ) : (
                          <ArrowUpFromLine size={14} />
                        )}{" "}
                        {movement.reason}
                      </span>
                    </td>
                    <td>
                      {movement.product.name}
                      <small className="subline">{movement.product.sku}</small>
                    </td>
                    <td className="right mono">
                      {movement.type === "IN" ? "+" : "-"}
                      {movement.quantity}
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
