import { FormEvent, useEffect, useState } from "react";
import { Building2, Camera, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api } from "../../shared/api/client";
import type { Category, Product, Store } from "../../shared/types";
import { useActiveStoreId } from "../../hooks/useActiveStoreId";
import { formatMoney, parseMoney } from "../../utils/money";
import { BarcodeScannerModal } from "../../shared/components/BarcodeScannerModal";
import { Empty, Loading, PageTitle } from "../../shared/components/Feedback";
import { Modal, ModalActions } from "../../shared/components/Modal";
import { MoneyInput } from "../../shared/components/MoneyInput";
import { useAppStore } from "../../store/app.store";
import { isAdmin } from "../../utils/permissions";

export function Products() {
  const storeId = useActiveStoreId();
  const setActiveStoreId = useAppStore((state) => state.setActiveStoreId);
  const canDelete = isAdmin();
  const [items, setItems] = useState<Product[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [search, setSearch] = useState("");
  const [scannedSku, setScannedSku] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api(`/products?search=${encodeURIComponent(search)}${storeId ? `&storeId=${storeId}` : ""}`)
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [search, storeId]);

  useEffect(() => {
    api("/stores").then(setStores).catch(() => setStores([]));
  }, []);

  async function remove(product: Product) {
    if (!window.confirm(`¿Eliminar ${product.name}? El producto quedará inactivo y conservará su historial.`)) return;
    try {
      await api(`/products/${product.id}`, { method: "DELETE" });
      load();
    } catch (error: any) {
      window.alert(error.message);
    }
  }

  return <>
    <PageTitle title="Productos" eyebrow="CATÁLOGO BASE" action={<button className="button primary" onClick={() => setSelected({ id: 0, sku: "", name: "", categoryId: 0, brandName: "", costPrice: 0, salePrice: 0, currentStock: 0, minStock: 0, isActive: true, storeId: storeId || 0 })}><Plus size={17} /> Nuevo producto</button>} />
    <div className="toolbar">
      <div className="search"><Search size={17} /><input placeholder="Buscar por nombre, SKU o categoría" value={search} onChange={(event) => { setSearch(event.target.value); setScannedSku(""); }} /><button type="button" className="scan-trigger" onClick={() => setScannerOpen(true)} aria-label="Buscar por código de barras" title="Buscar por código de barras"><Camera size={17} /></button></div>
       <label className="store-selector"><Building2 size={15} /><span>Tienda</span><select value={storeId || ""} onChange={(event) => setActiveStoreId(Number(event.target.value))}>{stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</select></label>
      <span className="result-count">{items.length} productos activos</span>
    </div>
    {scannedSku && !loading && !items.length && <div className="scan-notice">No encontramos un producto con el código <b className="mono">{scannedSku}</b>.</div>}
    <div className="table-wrap"><table><thead><tr><th>Producto</th><th>Categoría</th><th>Proveedor</th><th>Stock</th><th>Precio costo</th><th>Precio venta</th><th>Margen</th><th>Acciones</th></tr></thead><tbody>
      {loading ? <tr><td colSpan={8}><Loading /></td></tr> : items.map((product) => {
        const cost = Number(product.costPrice);
        const sale = Number(product.salePrice);
        const margin = cost > 0 ? ((sale - cost) / cost) * 100 : 0;
        return <tr key={product.id}><td><b>{product.name}</b><small className="subline mono">{product.sku}</small></td><td>{product.category?.name || "Sin categoría"}</td><td>{product.supplier?.name || "Sin proveedor"}</td><td><span className={product.currentStock <= product.minStock ? "stock low" : "stock"}>{product.currentStock}</span></td><td className="mono">{formatMoney(cost)}</td><td className="mono">{formatMoney(sale)}</td><td className={margin > 0 ? "margin-positive mono" : "margin-zero mono"}>{margin.toFixed(0)}%</td><td><div className="row-actions"><button className="table-action" onClick={() => setSelected(product)}><Pencil size={13} /> Editar</button>{canDelete && <button className="table-action danger" onClick={() => remove(product)}><Trash2 size={13} /> Eliminar</button>}</div></td></tr>;
      })}
    </tbody></table>{!loading && !items.length && <Empty title="No hay productos" text="Agrega un producto o cambia la búsqueda." />}</div>
    {selected && <ProductModal product={selected.id ? selected : undefined} close={() => setSelected(null)} done={() => { setSelected(null); load(); }} />}
  </>;
}

export function ProductModal({ product, close, done }: { product?: Product; close: () => void; done: () => void }) {
  const activeStoreId = useActiveStoreId();
  const [form, setForm] = useState<any>(product ? { ...product, categoryId: product.categoryId || "", supplierId: product.supplierId || "", storeId: product.storeId || "" } : { sku: "", name: "", categoryId: "", brandName: "", costPrice: 0, salePrice: 0, currentStock: 0, minStock: 0, supplierId: "", storeId: activeStoreId || "" });
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    api("/suppliers").then(setSuppliers).catch(() => setSuppliers([]));
    api("/stores").then(setStores).catch(() => setStores([]));
    api("/categories").then(setCategories).catch(() => setCategories([]));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      const body = { sku: form.sku, name: form.name, categoryId: +form.categoryId, brandName: form.brandName || undefined, costPrice: parseMoney(form.costPrice), salePrice: parseMoney(form.salePrice), currentStock: +form.currentStock, minStock: +form.minStock, supplierId: form.supplierId ? +form.supplierId : null, storeId: +form.storeId };
      if (!body.storeId) throw new Error("Selecciona una tienda");
      if (!body.categoryId) throw new Error("Selecciona una categoría");
      if (body.costPrice === null || body.salePrice === null) throw new Error("Escribe un costo y un precio de venta válidos");
      await api(product ? `/products/${product.id}` : "/products", { method: product ? "PATCH" : "POST", body: JSON.stringify(body) });
      done();
    } catch (err: any) {
      setError(err.message);
    }
  }

  const field = (key: string, label: string, required = false) => <label>{label}<input required={required} value={form[key] || ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>;

  return <><Modal title={product ? "Editar producto" : "Nuevo producto"} close={close}><form onSubmit={save} className="modal-form"><div className="form-grid"><label>SKU<div className="field-with-action"><input required value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} />{!product && <button type="button" className="scan-trigger field-scan" onClick={() => setScannerOpen(true)} aria-label="Leer SKU con la cámara" title="Leer SKU con la cámara"><Camera size={17} /></button>}</div></label>{field("name", "Nombre", true)}<label>Categoría<select required value={form.categoryId || ""} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">Selecciona una categoría</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>{field("brandName", "Marca")}<label>Proveedor<select value={form.supplierId || ""} onChange={(event) => setForm({ ...form, supplierId: event.target.value })}><option value="">Sin proveedor</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label><label>Tienda<select required value={form.storeId || ""} onChange={(event) => setForm({ ...form, storeId: event.target.value })}><option value="">Selecciona una tienda</option>{stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</select></label><MoneyInput label="Costo" value={form.costPrice} onChange={(value) => setForm({ ...form, costPrice: value })} /><MoneyInput label="Precio de venta" value={form.salePrice} onChange={(value) => setForm({ ...form, salePrice: value })} /><label>Stock actual<input type="number" min="0" step="1" value={form.currentStock} onChange={(event) => setForm({ ...form, currentStock: event.target.value })} /></label><label>Stock mínimo<input type="number" min="0" step="1" value={form.minStock} onChange={(event) => setForm({ ...form, minStock: event.target.value })} /></label></div>{error && <div className="form-error">{error}</div>}<ModalActions close={close} /></form></Modal>{scannerOpen && <BarcodeScannerModal close={() => setScannerOpen(false)} onDetected={(value) => { setForm({ ...form, sku: value }); setScannerOpen(false); }} />}</>;
}
