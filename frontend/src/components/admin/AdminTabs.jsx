import { NavLink } from "react-router-dom";

const TABS = [
  { to: "/admin/courses", label: "📚 Courses" },
  { to: "/admin/content", label: "📝 Content" },
];

export default function AdminTabs() {
  return (
    <nav className="adminTabs">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          className={({ isActive }) => `adminTab ${isActive ? "adminTab--active" : ""}`}
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}