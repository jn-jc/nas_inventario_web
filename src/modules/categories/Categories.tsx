import { FormEvent, useEffect, useState } from "react";
import { ArchiveRestore, Check, Edit3, Layers3, Plus, X } from "lucide-react";
import { api } from "../../shared/api/client";
import type { Category } from "../../shared/types";
import { Empty, Loading, PageTitle } from "../../shared/components/Feedback";
import { Modal, ModalActions } from "../../shared/components/Modal";
import { isAdmin } from "../../utils/permissions";

const initials = (name: string) => name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

export function Categories() {
  const [items, setItems] = useState<Category[]>([]);
  const [selected, setSelected] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const canDelete = isAdmin();
  const load = () => { setLoading(true); api("/categories?active=all").then(setItems).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  async function toggle(category: Category) {
    try { await api(`/categories/${category.id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !category.isActive }) }); load(); }
    catch (error: any) { window.alert(error.message); }
  }

  return <>
    <PageTitle title="Categorías" eyebrow="ORDEN DEL CATÁLOGO" action={<button className="button primary" onClick={() => setSelected({ id: 0, name: "", slug: "", isActive: true })}><Plus size={17} /> Nueva categoría</button>} />
    <div className="category-intro"><div className="category-intro-mark"><Layers3 size={25} /></div><div><b>Un estante para cada familia</b><p>Las categorías mantienen el catálogo legible. Desactiva una cuando ya no quieras usarla en productos nuevos.</p></div><span className="category-intro-count">{items.filter((item) => item.isActive).length} activas</span></div>
    {loading ? <Loading /> : <div className="category-shelf">{items.map((category) => <article className={category.isActive ? "category-card" : "category-card inactive"} key={category.id}><div className="category-card-top"><span className="category-token">{initials(category.name)}</span><span className={category.isActive ? "category-status active" : "category-status"}>{category.isActive ? "Activa" : "Inactiva"}</span></div><h2>{category.name}</h2><div className="category-card-meta"><strong>{category._count?.products || 0}</strong><span>productos activos</span></div><div className="category-card-actions"><button className="table-action" onClick={() => setSelected(category)}><Edit3 size={13} /> Editar</button>{canDelete && <button className="table-action" onClick={() => toggle(category)}>{category.isActive ? <><X size={13} /> Desactivar</> : <><ArchiveRestore size={13} /> Reactivar</>}</button>}</div></article>)}{!items.length && <Empty title="No hay categorías" text="Crea una para ordenar tus productos." />}</div>}
    {selected && <CategoryModal category={selected.id ? selected : undefined} close={() => setSelected(null)} done={() => { setSelected(null); load(); }} />}
  </>;
}

function CategoryModal({ category, close, done }: { category?: Category; close: () => void; done: () => void }) {
  const [name, setName] = useState(category?.name || "");
  const [error, setError] = useState("");
  async function save(event: FormEvent) { event.preventDefault(); try { await api(category ? `/categories/${category.id}` : "/categories", { method: category ? "PATCH" : "POST", body: JSON.stringify({ name }) }); done(); } catch (err: any) { setError(err.message); } }
  return <Modal title={category ? "Editar categoría" : "Nueva categoría"} close={close}><form onSubmit={save} className="modal-form"><label>Nombre de la categoría<input required minLength={2} maxLength={60} autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Bebidas" /></label><p className="category-form-hint"><Check size={14} /> Se aplicará a todas las tiendas.</p>{error && <div className="form-error">{error}</div>}<ModalActions close={close} /></form></Modal>;
}
