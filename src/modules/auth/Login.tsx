import { FormEvent, useState } from "react";
import { ChevronRight, CircleAlert } from "lucide-react";
import { api } from "../../shared/api/client";
import { useAppStore, type SessionUser } from "../../store/app.store";
export function Login() {
  const setUser = useAppStore((state) => state.setUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
       setUser(data.user as SessionUser);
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
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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
