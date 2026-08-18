import { FormEvent, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api } from "../../shared/api/client";
import type { User } from "../../shared/types";
import { PageTitle } from "../../shared/components/Feedback";
import { Modal, ModalActions } from "../../shared/components/Modal";

export function Users() {
  const [items, setItems] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<User | null>(null);
  const load = () => api(`/users?search=${encodeURIComponent(search)}`).then(setItems);
  useEffect(() => { const timer = setTimeout(load, 200); return () => clearTimeout(timer); }, [search]);

  async function remove(user: User) {
    if (!window.confirm(`¿Eliminar a ${user.name}? El usuario quedará inactivo.`)) return;
    try { await api(`/users/${user.id}`, { method: "DELETE" }); load(); }
    catch (error: any) { window.alert(error.message); }
  }

  return <><PageTitle title="Usuarios" eyebrow="ACCESOS DEL SISTEMA" action={<button className="button primary" onClick={() => setSelected({ id: 0, name: "", email: "", role: "VIEWER", createdAt: "" })}><Plus size={17} /> Nuevo usuario</button>} /><div className="toolbar"><div className="search"><Search size={17} /><input placeholder="Buscar por nombre o correo" value={search} onChange={(event) => setSearch(event.target.value)} /></div><span className="result-count">{items.length} usuarios activos</span></div><div className="table-wrap"><table><thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Alta</th><th>Acciones</th></tr></thead><tbody>{items.map((user) => <tr key={user.id}><td><b>{user.name}</b></td><td>{user.email}</td><td><span className={user.role === "ADMIN" ? "role-pill admin" : "role-pill"}>{user.role === "ADMIN" ? "Administrador" : "Viewer"}</span></td><td className="mono">{new Date(user.createdAt).toLocaleDateString("es-MX")}</td><td><div className="row-actions"><button className="table-action" onClick={() => setSelected(user)}><Pencil size={13} /> Editar</button><button className="table-action danger" onClick={() => remove(user)}><Trash2 size={13} /> Eliminar</button></div></td></tr>)}</tbody></table>{!items.length && <div className="empty"><b>No hay usuarios</b><span>Crea el primer usuario del sistema.</span></div>}</div>{selected && <UserModal user={selected.id ? selected : undefined} close={() => setSelected(null)} done={() => { setSelected(null); load(); }} />}</>;
}

export function UserModal({ user, close, done }: { user?: User; close: () => void; done: () => void }) {
  const [form, setForm] = useState<{ name: string; email: string; password: string; role: "ADMIN" | "VIEWER" }>({ name: user?.name || "", email: user?.email || "", password: "", role: user?.role || "VIEWER" });
  const [error, setError] = useState("");
  async function save(event: FormEvent) {
    event.preventDefault(); setError("");
    try {
      if (!user && form.password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres");
      const body: { name: string; email: string; password?: string; role: "ADMIN" | "VIEWER" } = { name: form.name, email: form.email, role: form.role as "ADMIN" | "VIEWER" };
      if (form.password) body.password = form.password;
      await api(user ? `/users/${user.id}` : "/users", { method: user ? "PATCH" : "POST", body: JSON.stringify(body) });
      done();
    } catch (err: any) { setError(err.message); }
  }
  return <Modal title={user ? "Editar usuario" : "Nuevo usuario"} close={close}><form onSubmit={save} className="modal-form"><label>Nombre<input required minLength={2} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Correo electrónico<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>Rol<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as "ADMIN" | "VIEWER" })}><option value="VIEWER">Viewer</option><option value="ADMIN">Administrador</option></select></label><label>Contraseña <span className="optional">{user ? "dejar vacía para conservarla" : "mínimo 8 caracteres"}</span><input required={!user} minLength={8} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>{error && <div className="form-error">{error}</div>}<ModalActions close={close} /></form></Modal>;
}
