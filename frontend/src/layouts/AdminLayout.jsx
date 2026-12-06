import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  MdSchool,
  MdLibraryBooks,
  MdArrowBack,
  MdMenu,
  MdUploadFile,
  MdForum,
  MdDashboard,
  MdPeople,
  MdPsychology,
  MdSportsEsports,
  MdAdminPanelSettings,
  MdManageAccounts,
} from "react-icons/md";
import { useAuth } from "../context/AuthContext";
import AdminBell from "../components/AdminBell";
import "../styles/adminLayout.css";

// FACULTY sees only their own work: their students, their courses, content upload, doubts
const FACULTY_NAV = [
  {
    section: "My students",
    items: [
      { icon: <MdDashboard />, label: "Class overview", path: "/admin/overview" },
      { icon: <MdPeople />, label: "Students", path: "/admin/students" },
    ],
  },
  {
    section: "My courses",
    items: [
      { icon: <MdSchool />, label: "Courses", path: "/admin/courses" },
      { icon: <MdLibraryBooks />, label: "Content", path: "/admin/content" },
      { icon: <MdUploadFile />, label: "Import from document", path: "/admin/import" },
    ],
  },
  {
    section: "Support",
    items: [{ icon: <MdForum />, label: "Doubts", path: "/admin/doubts" }],
  },
];

// ADMIN sees the whole platform
const ADMIN_NAV = [
  {
    section: "Platform",
    items: [
      { icon: <MdAdminPanelSettings />, label: "Platform overview", path: "/admin/platform" },
      { icon: <MdManageAccounts />, label: "Users & roles", path: "/admin/users" },
    ],
  },
  {
    section: "Students",
    items: [
      { icon: <MdPeople />, label: "All students", path: "/admin/students" },
      { icon: <MdDashboard />, label: "Class overview", path: "/admin/overview" },
      { icon: <MdPsychology />, label: "Model Lab", path: "/admin/ml" },
    ],
  },
  {
    section: "Content",
    items: [
      { icon: <MdSchool />, label: "All courses", path: "/admin/courses" },
      { icon: <MdLibraryBooks />, label: "Content", path: "/admin/content" },
      { icon: <MdUploadFile />, label: "Import from document", path: "/admin/import" },
      { icon: <MdSportsEsports />, label: "Games & Questions", path: "/admin/games" },
    ],
  },
  {
    section: "Support",
    items: [{ icon: <MdForum />, label: "All doubts", path: "/admin/doubts" }],
  },
];

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  const NAV = user?.role === "admin" ? ADMIN_NAV : FACULTY_NAV;
  const all = NAV.flatMap((s) => s.items);
  const current = all.find((i) => isActive(i.path));

  return (
    <div className="adm-shell">
      <aside className={`adm-side ${open ? "adm-side--open" : ""}`}>
        <div className="adm-brand">
          <span className="adm-logo">PG</span>
          <div>
            <b>PrepGenius</b>
            <small>{user?.role === "admin" ? "Admin Console" : "Faculty Console"}</small>
          </div>
        </div>

        {NAV.map((sec) => (
          <div key={sec.section} className="adm-section">
            <p className="adm-sectionTitle">{sec.section}</p>
            {sec.items.map((item) => (
              <button
                key={item.path}
                className={`adm-nav ${isActive(item.path) ? "adm-nav--active" : ""}`}
                onClick={() => {
                  navigate(item.path);
                  setOpen(false);
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        ))}

        <button className="adm-back" onClick={() => { logout(); navigate("/login"); }}>
          <MdArrowBack /> Log out
        </button>
      </aside>

      {open && <div className="adm-scrim" onClick={() => setOpen(false)} />}

      <div className="adm-main">
        <header className="adm-top">
          <button className="adm-burger" onClick={() => setOpen(true)}>
            <MdMenu />
          </button>
          <div className="adm-crumb">
            <span>{user?.role === "admin" ? "Admin" : "Faculty"}</span>
            <i>/</i>
            <b>{current ? current.label : "Console"}</b>
          </div>
          <AdminBell />
          <div className="adm-user">
            <span>{user?.name || "Admin"}</span>
            <i>{(user?.name || "A").charAt(0).toUpperCase()}</i>
          </div>
        </header>
        <div className="adm-content">{children}</div>
      </div>
    </div>
  );
}