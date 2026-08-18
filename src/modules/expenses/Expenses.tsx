import { FormEvent, useEffect, useState } from "react";
import { Building2, ChevronDown, Pencil, Plus, Search, Ban } from "lucide-react";
import { api } from "../../shared/api/client";
import type { Expense, Store, User } from "../../shared/types";
import { useActiveStoreId } from "../../hooks/useActiveStoreId";
import { Modal, ModalActions } from "../../shared/components/Modal";
import { Empty, Loading, PageTitle } from "../../shared/components/Feedback";
import { MoneyInput } from "../../shared/components/MoneyInput";
import { formatMoney, parseMoney } from "../../utils/money";
import { isAdmin } from "../../utils/permissions";

const categoryLabels: Record<string, string> = {
  RENT: "Renta",
  SERVICES: "Servicios",
  TRANSPORT: "Transporte",
  PAYROLL: "Nómina",
  PURCHASE: "Compras",
  MAINTENANCE: "Mantenimiento",
  TAXES: "Impuestos",
  OTHER: "Otros",
};

const paymentLabels: Record<string, string> = {
  CASH: "Efectivo",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
  OTHER: "Otro",
};

const today = () => new Date().toISOString().slice(0, 10);

export function Expenses() {
  const activeStoreId = useActiveStoreId();
  const canDelete = isAdmin();
  const [items, setItems] = useState<Expense[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [storeFilter, setStoreFilter] = useState("");
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [includeVoided, setIncludeVoided] = useState(false);
  const [selected, setSelected] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (storeFilter) params.set("storeId", storeFilter);
    if (category) params.set("category", category);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (search) params.set("search", search);
    if (includeVoided) params.set("includeVoided", "true");
    api(`/expenses?${params}`).then(setItems).finally(() => setLoading(false));
  };

  useEffect(() => {
    Promise.all([api("/stores"), api("/users")]).then(([storeItems, userItems]) => {
      setStores(storeItems);
      setUsers(userItems);
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(load, 180);
    return () => clearTimeout(timer);
  }, [search, storeFilter, category, from, to, includeVoided]);

  const total = items.reduce((sum, item) => sum + (item.voidedAt ? 0 : Number(item.amount)), 0);

  async function voidExpense(expense: Expense) {
    const reason = window.prompt("Motivo de la anulación:");
    if (!reason?.trim()) return;
    try {
      await api(`/expenses/${expense.id}/void`, { method: "PATCH", body: JSON.stringify({ reason }) });
      load();
    } catch (error: any) {
      window.alert(error.message);
    }
  }

  return <>
    <PageTitle title="Gastos" eyebrow="CONTROL DE EGRESOS" action={<button className="button primary" onClick={() => setSelected({ id: 0, amount: 0, description: "", category: "OTHER", expenseDate: today(), paymentMethod: "CASH", responsibleUser: { id: 0, name: "", email: "" }, recordedBy: { id: 0, name: "", email: "" } })}><Plus size={17} /> Registrar gasto</button>} />
    <div className="toolbar">
      <div className="search"><Search size={17} /><input placeholder="Buscar por descripción o referencia" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      <label className="store-selector"><Building2 size={15} /><span>Tienda</span><select value={storeFilter} onChange={(event) => setStoreFilter(event.target.value)}><option value="">Todas las tiendas</option>{stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</select></label>
      <span className="result-count">{formatMoney(total)} · {items.length} registros</span>
    </div>
    <div className="filter-row">
      <label className="date-filter">Desde<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
      <label className="date-filter">Hasta<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
      <span className="expense-select-wrap expense-filter-wrap"><select className="expense-select expense-filter-select" aria-label="Filtrar por categoría" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Todas las categorías</option>{Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><ChevronDown size={14} aria-hidden="true" /></span>
      <label className="check-filter"><input type="checkbox" checked={includeVoided} onChange={(event) => setIncludeVoided(event.target.checked)} /> Mostrar anulados</label>
    </div>
    <div className="table-wrap"><table><thead><tr><th>Fecha</th><th>Descripción</th><th>Categoría</th><th>Tienda</th><th>Responsable</th><th className="right">Importe</th><th>Acciones</th></tr></thead><tbody>
      {loading ? <tr><td colSpan={7}><Loading /></td></tr> : items.map((expense) => <tr key={expense.id} className={expense.voidedAt ? "muted-row" : ""}>
        <td className="mono">{new Date(expense.expenseDate).toLocaleDateString("es-MX", { timeZone: "UTC" })}</td>
        <td><b>{expense.description}</b>{expense.reference && <small className="subline mono">Ref. {expense.reference}</small>}{expense.voidedAt && <small className="subline danger-text">Anulado: {expense.voidReason}</small>}</td>
        <td>{categoryLabels[expense.category] || expense.category}</td>
        <td>{expense.store?.name || "Gasto general"}</td>
        <td>{expense.responsibleUser.name}</td>
        <td className="right mono">{formatMoney(expense.amount)}</td>
        <td><div className="row-actions">{!expense.voidedAt && <><button className="table-action" onClick={() => setSelected(expense)}><Pencil size={13} /> Editar</button>{canDelete && <button className="table-action danger" onClick={() => voidExpense(expense)}><Ban size={13} /> Anular</button>}</>}</div></td>
      </tr>)}
    </tbody></table>{!loading && !items.length && <Empty title="No hay gastos" text="Registra el primer gasto o cambia los filtros." />}</div>
    {selected && <ExpenseModal expense={selected.id ? selected : undefined} stores={stores} users={users} activeStoreId={activeStoreId} close={() => setSelected(null)} done={() => { setSelected(null); load(); }} />}
  </>;
}

function ExpenseModal({ expense, stores, users, activeStoreId, close, done }: { expense?: Expense; stores: Store[]; users: User[]; activeStoreId?: number; close: () => void; done: () => void }) {
  const [form, setForm] = useState({ amount: expense?.amount || 0, description: expense?.description || "", category: expense?.category || "OTHER", expenseDate: expense?.expenseDate?.slice(0, 10) || today(), paymentMethod: expense?.paymentMethod || "CASH", reference: expense?.reference || "", notes: expense?.notes || "", storeId: expense?.storeId?.toString() || activeStoreId?.toString() || "", responsibleUserId: expense?.responsibleUser.id?.toString() || "" });
  const [error, setError] = useState("");

  async function save(event: FormEvent) {
    event.preventDefault();
    const amount = parseMoney(form.amount);
    if (!amount || amount <= 0) { setError("El importe debe ser mayor que cero"); return; }
    try {
      await api(expense ? `/expenses/${expense.id}` : "/expenses", { method: expense ? "PATCH" : "POST", body: JSON.stringify({ amount, description: form.description, category: form.category, expenseDate: form.expenseDate, paymentMethod: form.paymentMethod, reference: form.reference || undefined, notes: form.notes || undefined, storeId: form.storeId ? +form.storeId : null, responsibleUserId: +form.responsibleUserId }) });
      done();
    } catch (err: any) { setError(err.message); }
  }

  return <Modal title={expense ? "Editar gasto" : "Registrar gasto"} close={close}><form onSubmit={save} className="modal-form">
    <div className="form-grid"><MoneyInput label="Importe" value={form.amount} onChange={(amount) => setForm({ ...form, amount })} /><label>Fecha del gasto<input type="date" required value={form.expenseDate} onChange={(event) => setForm({ ...form, expenseDate: event.target.value })} /></label></div>
    <label>Descripción<input required maxLength={150} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
    <div className="form-grid"><label className="expense-category-field">Categoría<span className="expense-select-wrap"><select className="expense-select" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><ChevronDown size={15} aria-hidden="true" /></span></label><label>Método de pago<select className="expense-select" value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}>{Object.entries(paymentLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
    <div className="form-grid"><label>Tienda<select value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}><option value="">Gasto general</option>{stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</select></label><label>Responsable<select required value={form.responsibleUserId} onChange={(event) => setForm({ ...form, responsibleUserId: event.target.value })}><option value="">Selecciona un usuario</option>{users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label></div>
    <div className="form-grid"><label>Referencia <span className="optional">opcional</span><input maxLength={100} value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></label><label>Notas <span className="optional">opcional</span><input maxLength={500} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label></div>
    {error && <div className="form-error">{error}</div>}<ModalActions close={close} />
  </form></Modal>;
}
