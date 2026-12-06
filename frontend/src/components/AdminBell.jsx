import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { MdNotifications } from "react-icons/md";
import { useAuth } from "../context/AuthContext";
import { getMyNotifications, markNotificationRead, markAllNotificationsRead } from "../services/api";

const ICON = { doubt: "❓", access_request: "🔐", new_student: "🎓", new_content: "📚", at_risk: "⚠️" };

// notification bell for the faculty/admin top bar (polls every 20 s)
export default function AdminBell() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const load = () =>
    getMyNotifications()
      .then((r) => setItems(r.data.notifications || []))
      .catch(() => {});

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const unread = items.filter((n) => !n.read).length;

  const go = async (n) => {
    if (!n.read) {
      await markNotificationRead(n._id).catch(() => {});
      setItems((p) => p.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
    }
    setOpen(false);
    if (n.type === "doubt") navigate("/admin/doubts");
    else if (n.type === "access_request" || n.type === "new_student") navigate("/admin/users");
    else if (n.link) navigate(n.link);
  };

  const readAll = async () => {
    await markAllNotificationsRead().catch(() => {});
    setItems((p) => p.map((x) => ({ ...x, read: true })));
  };

  return (
    <div className="adm-bell" ref={ref}>
      <button className="adm-bell__btn" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
        <MdNotifications />
        {unread > 0 && <span className="adm-bell__count">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="adm-bell__panel">
          <div className="adm-bell__head">
            <b>Notifications</b>
            {unread > 0 && <button onClick={readAll}>Mark all read</button>}
          </div>
          <div className="adm-bell__list">
            {items.length === 0 ? (
              <p className="adm-bell__empty">{isAdmin ? "No new alerts yet. You will see doubts, new students, access requests and new content here." : "No new alerts. You will see new doubts and students who need help here."}</p>
            ) : (
              items.slice(0, 15).map((n) => (
                <button key={n._id} className={`adm-bell__item ${n.read ? "" : "unread"}`} onClick={() => go(n)}>
                  <span>{ICON[n.type] || "🔔"} {n.message}</span>
                  <small>{new Date(n.createdAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</small>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
