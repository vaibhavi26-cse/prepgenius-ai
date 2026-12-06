import { useState, useEffect, useRef } from "react";
import {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
  searchContent,
  getGardenSummary,
  getPrivateProfile,
} from "../services/api";
import { useNavigate, useLocation } from "react-router-dom";
import {
  MdDashboard,
  MdMenuBook,
  MdSchool,
  MdWork,
  MdDescription,
  MdVideoCall,
  MdCalendarMonth,
  MdBarChart,
  MdPerson,
  MdSettings,
  MdLogout,
  MdMenu,
  MdChevronLeft,
  MdSearch,
  MdNotifications,
  MdAdminPanelSettings,
  MdClose,
  MdAutorenew,
  MdForum,
  MdSportsEsports,
} from "react-icons/md";
import Logo from "../components/common/Logo";
import { useAuth } from "../context/AuthContext";
import "../styles/layout.css";

const navItems = [
  { icon: <MdDashboard />, label: "Dashboard", path: "/dashboard" },
  { icon: <MdMenuBook />, label: "Courses", path: "/learning" },
  { icon: <MdWork />, label: "Placement Hub", path: "/placement" },
  { icon: <MdBarChart />, label: "Leaderboard", path: "/leaderboard" },
  { icon: <MdDescription />, label: "Resume Analyzer", path: "/resume" },
  { icon: <MdVideoCall />, label: "Mock Interview", path: "/mock-interview" },
  { icon: <MdCalendarMonth />, label: "Study Plan", path: "/study-plan" },
  { icon: <MdAutorenew />, label: "Mistake Garden", path: "/garden" },
  { icon: <MdSportsEsports />, label: "Brain Games", path: "/games" },
  { icon: <MdForum />, label: "Doubts", path: "/doubts" },
  { icon: <MdPerson />, label: "Profile", path: "/profile" },
];

const adminNavItem = {
  icon: <MdAdminPanelSettings />,
  label: "Admin Panel",
  path: "/admin/overview",
};
const NOTIF_TYPE_LABELS = {
  note: "Note",
  pdf: "PDF",
  resource: "Resource",
  quiz: "Quiz",
  mcq: "MCQ",
  interviewQuestion: "Interview Question",
  mockTest: "Mock Test",
  dsaProblem: "DSA Problem",
  resumeTemplate: "Resume Template",
  companyQuestion: "Company Question",
  codingChallenge: "Coding Challenge",
  video: "Video",
};
const LEARNING_TYPES = [
  "note",
  "pdf",
  "resource",
  "quiz",
  "mcq",
  "interviewQuestion",
  "mockTest",
  "video",
];
const PLACEMENT_TYPES = [
  "dsaProblem",
  "resumeTemplate",
  "companyQuestion",
  "codingChallenge",
];

const formatNotifMessage = (message) => {
  let out = message;
  Object.entries(NOTIF_TYPE_LABELS).forEach(([key, label]) => {
    out = out.replace(new RegExp(`\\b${key}\\b`, "g"), label);
  });
  return out;
};

const MainLayout = ({ children, user: userProp }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: authUser } = useAuth();
  const user = userProp || authUser;
  const [collapsed, setCollapsed] = useState(false);
  // the profile photo (stored encrypted) for the round avatar at the top right
  const [myPhoto, setMyPhoto] = useState("");
  useEffect(() => {
    getPrivateProfile().then((r) => setMyPhoto(r.data.photo || "")).catch(() => {});
    const onPhoto = (e) => setMyPhoto(e.detail || "");
    window.addEventListener("profile-photo-updated", onPhoto);
    return () => window.removeEventListener("profile-photo-updated", onPhoto);
  }, []);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [greeting, setGreeting] = useState("");

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [gardenDue, setGardenDue] = useState(0);
  const searchRef = useRef(null);

  useEffect(() => {
    const fetchNotifs = () => {
      getMyNotifications()
        .then((res) => {
          setNotifications(res.data.notifications);
          setUnreadCount(res.data.unreadCount);
        })
        .catch((err) => console.error("Failed to load notifications:", err));
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 60000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    const fetchDue = () =>
      getGardenSummary()
        .then((res) => setGardenDue(res.data.due || 0))
        .catch(() => {});
    fetchDue();
    const t = setInterval(fetchDue, 60000);
    return () => clearInterval(t);
  }, [location.pathname]);

  useEffect(() => {
    const handleContentDeleted = () => {
      getMyNotifications()
        .then((res) => {
          setNotifications(res.data.notifications);
          setUnreadCount(res.data.unreadCount);
        })
        .catch((err) => console.error("Failed to refresh notifications:", err));
    };
    window.addEventListener("content-deleted", handleContentDeleted);
    return () =>
      window.removeEventListener("content-deleted", handleContentDeleted);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target))
        setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target))
        setSearchOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timeout = setTimeout(() => {
      searchContent(searchQuery)
        .then((res) => setSearchResults(res.data.results))
        .catch((err) => console.error("Search failed:", err));
    }, 300); // debounce
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  const handleNotifClick = async (notif) => {
    if (!notif.read) {
      await markNotificationRead(notif._id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, read: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }

    const c = notif.content;
    if (c && LEARNING_TYPES.includes(c.type)) {
      navigate("/learning", {
        state: { subject: c.subject, contentId: c._id, type: c.type },
      });
    } else if (c && PLACEMENT_TYPES.includes(c.type)) {
      navigate("/placement", {
        state: { contentId: c._id, type: c.type, module: c.module },
      });
    } else if (notif.link) {
      navigate(notif.link);
    }

    setNotifOpen(false);
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };
  const handleDeleteNotification = async (e, id) => {
    e.stopPropagation();
    const prev = notifications;
    const deleted = notifications.find((n) => n._id === id);
    setNotifications((ns) => ns.filter((n) => n._id !== id));
    if (deleted && !deleted.read) setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await deleteNotification(id);
    } catch (err) {
      console.error("Failed to delete notification:", err);
      setNotifications(prev);
    }
  };

  const handleClearAll = async () => {
    const prev = notifications;
    setNotifications([]);
    setUnreadCount(0);
    try {
      await clearAllNotifications();
    } catch (err) {
      console.error("Failed to clear notifications:", err);
      setNotifications(prev);
    }
  };
  const handleResultClick = (result) => {
    navigate("/learning", {
      state: {
        subject: result.subject,
        contentId: result._id,
        type: result.type,
      },
    });
    setSearchQuery("");
    setSearchResults([]);
    setSearchOpen(false);
  };

  const handleNav = (path) => {
    navigate(path);
    setMobileOpen(false);
  };

  const userName = user?.name || "Vaibhavi";
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <div className="appShell">
      {/* Hamburger */}
      <button className="hamburger-btn" onClick={() => setMobileOpen(true)}>
        <MdMenu />
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      {/* ── SIDEBAR ── */}
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}
      >
        {/* Logo */}
        <div className="sidebar-logo">
          <Logo size="sm" />
        </div>

        {/* Nav Items */}
        <nav className="sidebar-nav">
          {navItems.map((item, i) => (
            <button
              key={item.path}
              className={`navItem staggerItem ${location.pathname === item.path ? "navItem--active" : ""}`}
              style={{ animationDelay: `${i * 40}ms` }}
              onClick={() => handleNav(item.path)}
              title={collapsed ? item.label : ""}
            >
              <span className="navIcon">{item.icon}</span>
              <span className="navLabel">{item.label}</span>
                            {item.path === "/garden" && gardenDue > 0 && (
                <span className="navBadge">{gardenDue}</span>
              )}
            </button>
          ))}


          <div className="sidebar-divider" />

          <button
            className="navItem navItem--logout"
            onClick={() => navigate("/")}
            title={collapsed ? "Logout" : ""}
          >
            <span className="navIcon">
              <MdLogout />
            </span>
            <span className="navLabel">Logout</span>
          </button>
        </nav>

        {/* Collapse Toggle */}
        <button
          className="sidebar-collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
        >
          <MdChevronLeft
            style={{
              transform: collapsed ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.3s ease",
            }}
          />
        </button>
      </aside>

      {/* ── CONTENT COLUMN ── */}
      <main className="contentColumn">
        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-search" ref={searchRef}>
            <MdSearch className="topbar-search-icon" />
            <input
              placeholder="Search anything..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
            />
            {searchOpen && searchQuery.trim() && (
              <div className="searchDropdown">
                {searchResults.length === 0 ? (
                  <div className="searchDropdown__empty">No results found.</div>
                ) : (
                  searchResults.map((r) => (
                    <div
                      key={r._id}
                      className="searchDropdown__item"
                      onClick={() => handleResultClick(r)}
                    >
                      <span className="searchDropdown__title">{r.title}</span>
                      <span className="searchDropdown__meta">
                        {r.subject} · {r.type}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="topbar-right">
            <div className="topbar-notifWrap" ref={notifRef}>
              <button
                className="topbar-icon-btn"
                onClick={() => setNotifOpen((o) => !o)}
              >
                <MdNotifications />
                {unreadCount > 0 && <span className="topbar-notif-dot" />}
              </button>

              {notifOpen && (
                <div className="notifDropdown">
                  <div className="notifDropdown__header">
                    <span>Notifications</span>
                    <div className="notifDropdown__headerActions">
                      {unreadCount > 0 && (
                        <button
                          className="notifDropdown__markAll"
                          onClick={handleMarkAllRead}
                        >
                          Mark all read
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          className="notifDropdown__clearAll"
                          onClick={handleClearAll}
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="notifDropdown__list">
                    {notifications.length === 0 ? (
                      <div className="notifDropdown__empty">
                        You're all caught up.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`notifDropdown__item ${n.read ? "" : "notifDropdown__item--unread"}`}
                          onClick={() => handleNotifClick(n)}
                        >
                          <div className="notifDropdown__itemBody">
                            <p className="notifDropdown__message">
                              {formatNotifMessage(n.message)}
                            </p>
                            <span className="notifDropdown__time">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <button
                            className="notifDropdown__deleteBtn"
                            onClick={(e) => handleDeleteNotification(e, n._id)}
                            aria-label="Delete notification"
                          >
                            <MdClose />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div
              className="topbar-avatar"
              onClick={() => navigate("/profile")}
              title="View Profile"
            >
              {myPhoto ? <img src={myPhoto} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : userInitial}
            </div>
          </div>
        </div>

        {/* Greeting — Dashboard only */}
        {location.pathname === "/dashboard" && (
          <div className="greeting reveal is-visible">
            <h1 className="greeting-title">
              {greeting}, {userName}! 👋
            </h1>
            <p className="greeting-sub">
              Let's continue your learning journey today! 🚀
            </p>
          </div>
        )}

        {/* Page Content */}
        <div className="pageTransition">{children}</div>
      </main>
    </div>
  );
};

export default MainLayout;
