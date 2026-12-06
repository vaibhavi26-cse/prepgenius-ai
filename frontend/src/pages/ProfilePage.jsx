import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { User, Phone, Cake, MapPin, GraduationCap, Building2, Briefcase, Code2, Camera, X, Mail, Trophy, Flame, Target, Puzzle } from "lucide-react";

import {
  getActivityHeatmap,
  getActivityYears,
  getActivityStreak,
  updateProfile,
  getMyRanks,
  getPrivateProfile,
  savePrivateProfile,
} from "../services/api";
import { Link } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import { useAuth } from "../context/AuthContext";

import "../styles/ProfilePage.css";
import "../styles/ProfileV2.css";
const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const getLevel = (count) => {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 7) return 3;
  return 4;
};

function buildWeeks(days) {
  if (!days.length) return [];
  const firstDate = new Date(days[0].date + "T00:00:00Z");
  const startDow = firstDate.getUTCDay(); // 0 = Sunday

  const padded = Array(startDow).fill(null).concat(days);
  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }
  return weeks;
}

function getMonthLabels(weeks) {
  const labels = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const firstRealDay = week.find((d) => d);
    if (!firstRealDay) return;
    const month = new Date(firstRealDay.date + "T00:00:00Z").getUTCMonth();
    if (month !== lastMonth) {
      labels.push({ index: wi, label: monthNames[month] });
      lastMonth = month;
    }
  });
  return labels;
}

const GENDERS = ["", "Female", "Male", "Other", "Prefer not to say"];
const EMPTY = { gender: "", phone: "", dob: "", bio: "", linkedin: "", github: "", photo: "" };

const ageOf = (dob) => {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  return Math.floor((Date.now() - d.getTime()) / (365.25 * 86400000));
};

const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const [heatmapDays, setHeatmapDays] = useState([]);
  const [years, setYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [streak, setStreak] = useState(0);
  const [ranks, setRanks] = useState(null);
  const [extra, setExtra] = useState(EMPTY); // gender, phone, dob, bio, links, photo
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getActivityYears().then((res) => setYears(res.data.years)).catch(() => {});
    getActivityStreak().then((res) => setStreak(res.data.currentStreak)).catch(() => {});
    getMyRanks().then((r) => setRanks(r.data)).catch(() => {});
    getPrivateProfile().then((r) => setExtra({ ...EMPTY, ...r.data })).catch(() => {});
  }, []);
  useEffect(() => {
    getActivityHeatmap(selectedYear).then((res) => setHeatmapDays(res.data.days)).catch(() => {});
  }, [selectedYear]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [open]);

  const weeks = buildWeeks(heatmapDays);
  const monthLabels = getMonthLabels(weeks);

  if (!user) {
    return (
      <MainLayout>
        <div className="text-secondary">Loading profile…</div>
      </MainLayout>
    );
  }

  const initials = (user.name || "U").split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
  const photo = extra.photo || user.avatar || "";
  const age = ageOf(extra.dob);

  // how complete the profile is (every field has a use, see the hints in the edit window)
  const checklist = [
    ["a profile photo", !!extra.photo], ["your gender", !!extra.gender], ["your phone number", !!extra.phone], ["your date of birth", !!extra.dob],
    ["your college", !!user.college], ["your branch", !!user.branch], ["your semester", !!user.semester], ["your city", !!user.location],
    ["a short bio", !!extra.bio], ["your LinkedIn link", !!extra.linkedin], ["your GitHub link", !!extra.github],
  ];
  const done = checklist.filter((c) => c[1]).length;
  const pct = Math.round((done / checklist.length) * 100);
  const nextHint = checklist.find((c) => !c[1]);

  const openEdit = () => {
    setDraft({ name: user.name || "", college: user.college || "", branch: user.branch || "", semester: user.semester || "", location: user.location || "", ...extra });
    setError("");
    setOpen(true);
  };
  const set = (f) => (e) => setDraft((d) => ({ ...d, [f]: e.target.value }));

  // shrink the chosen picture to 256 x 256 in the browser, so it stays small
  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setError("Please choose a JPG, PNG or WEBP picture."); return; }
    const img = new Image();
    img.onload = () => {
      const size = 256, c = document.createElement("canvas");
      c.width = c.height = size;
      const m = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
      setDraft((d) => ({ ...d, photo: c.toDataURL("image/jpeg", 0.85) }));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  };

  const save = async () => {
    if (!draft.name.trim()) { setError("Please enter your name."); return; }
    setSaving(true); setError("");
    try {
      const res = await updateProfile({ name: draft.name, college: draft.college, branch: draft.branch, semester: draft.semester, location: draft.location });
      await savePrivateProfile({ gender: draft.gender, phone: draft.phone, dob: draft.dob, bio: draft.bio, linkedin: draft.linkedin, github: draft.github, photo: draft.photo === extra.photo ? undefined : draft.photo });
      setUser(res.data.user);
      window.dispatchEvent(new CustomEvent("profile-photo-updated", { detail: draft.photo }));
      setExtra({ gender: draft.gender, phone: draft.phone, dob: draft.dob, bio: draft.bio, linkedin: draft.linkedin, github: draft.github, photo: draft.photo });
      setOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your profile. Please try again.");
    }
    setSaving(false);
  };

  const rankText = (r) => (r && r.points > 0 && r.rank ? `#${r.rank}` : "-");
  const info = [
    [User, "Gender", extra.gender], [Cake, "Date of birth", extra.dob ? `${extra.dob}${age !== null ? ` (${age} years)` : ""}` : ""], [Phone, "Phone", extra.phone],
    [Building2, "College", user.college], [GraduationCap, "Branch and semester", [user.branch, user.semester ? `Semester ${user.semester}` : ""].filter(Boolean).join(" · ")], [MapPin, "City", user.location],
  ];

  return (
    <MainLayout>
      <div className="pf">
        {/* Hero */}
        <section className="pf-hero">
          <div className="pf-banner" />
          <div className="pf-heroBody">
            <div className="pf-avatar">{photo ? <img src={photo} alt={user.name} /> : <span>{initials}</span>}</div>
            <div className="pf-id">
              <h1>{user.name}</h1>
              <p><Mail size={14} /> {user.email}</p>
              <div className="pf-tags">
                {user.branch && <span>{user.branch}</span>}
                {user.semester ? <span>Semester {user.semester}</span> : null}
                {user.college && <span>{user.college}</span>}
                {user.location && <span><MapPin size={12} /> {user.location}</span>}
              </div>
            </div>
            <button className="pf-btn pf-btn--primary" onClick={openEdit}>Edit profile</button>
          </div>
          <div className="pf-complete">
            <div className="pf-completeTop"><b>Profile {pct}% complete</b>{nextHint && <small>Next: add {nextHint[0]}</small>}</div>
            <div className="pf-bar"><i style={{ width: `${pct}%` }} /></div>
          </div>
        </section>

        {/* Stats */}
        <section className="pf-stats">
          <div className="pf-stat"><Trophy size={20} /><b>{(ranks ? ranks.totalPoints : user.points ?? 0).toLocaleString()}</b><span>Learning points</span></div>
          <div className="pf-stat"><Flame size={20} /><b>{streak}</b><span>Day streak</span></div>
          <div className="pf-stat"><Target size={20} /><b>{rankText(ranks?.dsa)}</b><span>DSA rank{ranks?.dsa?.of ? ` of ${ranks.dsa.of}` : ""}</span></div>
          <div className="pf-stat"><Puzzle size={20} /><b>{rankText(ranks?.challenges)}</b><span>Challenge rank{ranks?.challenges?.of ? ` of ${ranks.challenges.of}` : ""}</span></div>
        </section>

        <div className="pf-cols">
          <section className="pf-card">
            <h2>About me</h2>
            <p className="pf-bio">{extra.bio || <span className="pf-muted">Add a short bio so faculty and mentors know you better.</span>}</p>
            <div className="pf-info">
              {info.map(([Icon, label, value]) => (
                <div key={label} className="pf-infoRow">
                  <span className="pf-ico"><Icon size={16} /></span>
                  <div><small>{label}</small><b>{value || <span className="pf-muted">Not added</span>}</b></div>
                </div>
              ))}
            </div>
            <div className="pf-links">
              {extra.linkedin ? <a href={extra.linkedin} target="_blank" rel="noreferrer"><Briefcase size={15} /> LinkedIn</a> : null}
              {extra.github ? <a href={extra.github} target="_blank" rel="noreferrer"><Code2 size={15} /> GitHub</a> : null}
            </div>
          </section>

          <section className="pf-card">
            <div className="pf-cardHead"><h2>Your rankings</h2><Link to="/leaderboard">Full leaderboard →</Link></div>
            {!ranks ? <p className="pf-muted">Loading…</p> : (
              <div className="pf-rankList">
                {[{ t: "DSA practice", ...ranks.dsa }, { t: "Coding challenges", ...ranks.challenges }, { t: "Games", ...ranks.games }, ...ranks.courses.map((c) => ({ t: c.title, ...c }))].map((r) => (
                  <div key={r.t} className="pf-rankRow">
                    <span>{r.t}</span>
                    <b>{rankText(r)}</b>
                    <small>{r.points} pts{r.of ? ` · ${r.of} students` : ""}</small>
                  </div>
                ))}
              </div>
            )}
            <p className="pf-hint">Learning points = DSA points + coding challenge points + game points + course points.</p>
          </section>
        </div>

          {/* Activity heatmap */}
          <div className="pf-card pf-wideCard">
            <div className="activityHeatmap__header">
              <h2 className="profilePage__cardTitle">Activity</h2>
              <div className="activityHeatmap__years">
                {years.map((y) => (
                  <button
                    key={y}
                    className={
                      String(selectedYear) === y
                        ? "yearChip yearChip--active"
                        : "yearChip"
                    }
                    onClick={() => setSelectedYear(y)}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>

            <div className="activityHeatmap__scroll">
              <div
                className="activityHeatmap__months"
                style={{ gridTemplateColumns: `repeat(${weeks.length}, 12px)` }}
              >
                {monthLabels.map((m) => (
                  <span key={m.index} style={{ gridColumnStart: m.index + 1 }}>
                    {m.label}
                  </span>
                ))}
              </div>

              <div
                className="activityHeatmap__grid"
                style={{ gridTemplateColumns: `repeat(${weeks.length}, 12px)` }}
              >
                {weeks.map((week, wi) =>
                  week.map((day, di) => (
                    <div
                      key={`${wi}-${di}`}
                      className={
                        day
                          ? `activityHeatmap__cell activityHeatmap__cell--${getLevel(day.count)}`
                          : "activityHeatmap__cell activityHeatmap__cell--empty"
                      }
                      style={{ gridColumn: wi + 1, gridRow: di + 1 }}
                      title={
                        day
                          ? `${day.date}: ${day.count} activit${day.count === 1 ? "y" : "ies"}`
                          : ""
                      }
                    />
                  ))
                )}
              </div>
            </div>
          </div>

        {/* Edit window */}
        {open && draft && createPortal(
          <div className="pf-overlay" onClick={() => setOpen(false)}>
            <div className="pf-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit profile">
              <header className="pf-mHead">
                <h2>Edit profile</h2>
                <button className="pf-x" onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button>
              </header>
              <div className="pf-mBody">
                <div className="pf-photoEdit">
                  <div className="pf-avatar pf-avatar--lg">{draft.photo ? <img src={draft.photo} alt="" /> : <span>{initials}</span>}</div>
                  <div>
                    <label className="pf-btn pf-btn--ghost"><Camera size={15} /> Change photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} hidden /></label>
                    {draft.photo && <button className="pf-btn pf-btn--link" onClick={() => setDraft((d) => ({ ...d, photo: "" }))}>Remove</button>}
                    <small>JPG, PNG or WEBP. It is cropped to a square.</small>
                  </div>
                </div>

                <h3>Basic details</h3>
                <div className="pf-grid">
                  <label>Full name<input value={draft.name} onChange={set("name")} /></label>
                  <label>Gender<select value={draft.gender} onChange={set("gender")}>{GENDERS.map((g) => <option key={g} value={g}>{g || "Choose…"}</option>)}</select><em>Used only for anonymous class statistics.</em></label>
                  <label>Date of birth<input type="date" value={draft.dob} onChange={set("dob")} /><em>Used for age-group statistics. Nobody sees your exact date.</em></label>
                  <label>Phone number<input type="tel" value={draft.phone} onChange={set("phone")} placeholder="+91 98765 43210" /><em>Stored encrypted. Only you can see it.</em></label>
                </div>

                <h3>Education</h3>
                <div className="pf-grid">
                  <label className="pf-span2">College<input value={draft.college} onChange={set("college")} placeholder="Your college name" /></label>
                  <label>Branch<input value={draft.branch} onChange={set("branch")} placeholder="e.g. Computer Science" /></label>
                  <label>Semester<input value={draft.semester} onChange={set("semester")} placeholder="e.g. 7" /></label>
                  <label className="pf-span2">City<input value={draft.location} onChange={set("location")} placeholder="e.g. Udaipur" /><em>College, branch, semester and city help your faculty understand their class.</em></label>
                </div>

                <h3>About you</h3>
                <label className="pf-full">Bio<textarea rows={3} maxLength={300} value={draft.bio} onChange={set("bio")} placeholder="Tell us about your goals, for example the roles or companies you are preparing for." /><em>{draft.bio.length}/300</em></label>
                <div className="pf-grid">
                  <label>LinkedIn link<input type="url" value={draft.linkedin} onChange={set("linkedin")} placeholder="https://www.linkedin.com/in/your-name" /></label>
                  <label>GitHub link<input type="url" value={draft.github} onChange={set("github")} placeholder="https://github.com/your-name" /></label>
                </div>
                {error && <p className="pf-error">{error}</p>}
              </div>
              <footer className="pf-mFoot">
                <small>🔒 Your phone number, date of birth and photo are saved in encrypted form.</small>
                <div>
                  <button className="pf-btn pf-btn--ghost" onClick={() => setOpen(false)}>Cancel</button>
                  <button className="pf-btn pf-btn--primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
                </div>
              </footer>
            </div>
          </div>,
          document.body
        )}
      </div>
    </MainLayout>
  );
};

export default ProfilePage;
