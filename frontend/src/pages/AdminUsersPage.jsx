import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import { platformUsers, platformUpdateUser, platformCreateUser } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "../styles/faculty.css";
import "../styles/adminGames.css";

const EMPTY = { name: "", email: "", password: "", role: "faculty", department: "" };

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [params] = useSearchParams();
  const [list, setList] = useState([]);
  const [role, setRole] = useState("");
  const [status, setStatus] = useState(params.get("status") || "");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    try {
      const p = {};
      if (role) p.role = role;
      if (status) p.status = status;
      if (q) p.q = q;
      const r = await platformUsers(p);
      setList(r.data.users);
    } finally {
      setLoading(false);
    }
  }, [role, status, q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const flash = (m) => {
    setToast(m);
    setTimeout(() => setToast(""), 2200);
  };

  const patch = async (u, body, msg) => {
    try {
      await platformUpdateUser(u._id, body);
      flash(msg);
      load();
    } catch (e) {
      flash(e.response?.data?.message || "Update failed");
    }
  };

  const create = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await platformCreateUser(form);
      setForm(null);
      flash("Account created");
      load();
    } catch (ex) {
      setErr(ex.response?.data?.message || "Could not create the account.");
    }
  };

  return (
    <AdminLayout>
      <div className="fp agm">
        <div className="fp-head">
          <div>
            <h1>Users & roles</h1>
            <p>Approve faculty, change roles, and deactivate accounts.</p>
          </div>
          <button className="fp-btn fp-btn--primary" onClick={() => { setForm({ ...EMPTY }); setErr(""); }}>＋ Create account</button>
        </div>

        <div className="agm-filters">
          <input placeholder="Search name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option>
            <option value="student">Students</option>
            <option value="faculty">Faculty</option>
            <option value="admin">Admins</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Any status</option>
            <option value="pending">Faculty awaiting approval</option>
            <option value="inactive">Deactivated</option>
          </select>
        </div>

        <div className="agm-tableWrap">
          <table className="agm-table">
            <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="agm-muted">Loading…</td></tr>
              ) : list.length === 0 ? (
                <tr><td colSpan="5" className="agm-muted">No users match.</td></tr>
              ) : (
                list.map((u) => {
                  const self = u._id === me?._id;
                  return (
                    <tr key={u._id} className={u.active ? "" : "agm-off"}>
                      <td><b>{u.name}</b><br /><small className="agm-muted">{u.email}</small></td>
                      <td>
                        <select value={u.role} disabled={self} onChange={(e) => patch(u, { role: e.target.value }, "Role updated")}>
                          <option value="student">Student</option>
                          <option value="faculty">Faculty</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        {!u.active ? <span className="agm-chip" style={{ background: "#fee2e2", color: "#b91c1c" }}>Deactivated</span>
                          : u.role === "faculty" && !u.approved ? <span className="agm-chip" style={{ background: "#fef3c7", color: "#b45309" }}>Pending approval</span>
                          : <span className="agm-chip" style={{ background: "#dcfce7", color: "#15803d" }}>Active</span>}
                      </td>
                      <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="agm-actions">
                        {u.role === "faculty" && !u.approved && <button onClick={() => patch(u, { approved: true }, "Faculty approved")}>Approve</button>}
                        {!self && (u.active
                          ? <button className="danger" onClick={() => patch(u, { active: false }, "Account deactivated")}>Deactivate</button>
                          : <button onClick={() => patch(u, { active: true }, "Account reactivated")}>Reactivate</button>)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {toast && <div className="agm-toast">{toast}</div>}
      </div>

      {form && (
        <div className="agm-overlay" onClick={() => setForm(null)}>
          <form className="agm-modal" onClick={(e) => e.stopPropagation()} onSubmit={create}>
            <h2>Create account</h2>
            {err && <p className="agm-err">{err}</p>}
            <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label>Temporary password (min 8)<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
            <div className="agm-grid2">
              <label>Role
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="faculty">Faculty</option>
                  <option value="student">Student</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label>Department (optional)<input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></label>
            </div>
            <div className="agm-modalBtns">
              <button type="button" className="agm-btn" onClick={() => setForm(null)}>Cancel</button>
              <button className="agm-btn agm-btn--primary">Create</button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
