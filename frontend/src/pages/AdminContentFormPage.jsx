import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import MainLayout from "../layouts/AdminLayout";
import {
  createContent,
  updateContent,
  getAllContentAdmin,
  adminGetCourses,
  uploadFile,
    uploadVideoFile,
  extractNoteText,
} from "../services/api";
import Dropdown from "../components/Dropdown";
import AdminTabs from "../components/admin/AdminTabs";
import "../styles/AdminContentPage.css";

const SUBJECT_LABELS = {
  dsa: "DSA",
  oops: "OOPS",
  dbms: "DBMS",
  os: "OS",
  cn: "CN",
  aptitude: "Aptitude",
  interview: "Interview",
  webdev: "Web Dev",
  placement: "Placement",
};
const SUBJECTS = Object.entries(SUBJECT_LABELS).map(([value, label]) => ({
  value,
  label,
}));
const TYPES = [
  { value: "note", label: "Note" },
  { value: "pdf", label: "PDF" },
  { value: "resource", label: "Resource" },
  { value: "quiz", label: "Quiz" },
  { value: "mcq", label: "MCQ" },
  { value: "interviewQuestion", label: "Interview Question" },
  { value: "mockTest", label: "Mock Test" },
  { value: "video", label: "Video Tutorial" },
  { value: "dsaProblem", label: "DSA Problem" },
  { value: "resumeTemplate", label: "Resume Template" },
  { value: "companyQuestion", label: "Company Question" },
  { value: "codingChallenge", label: "Coding Challenge" },
];
const PLACEMENT_ONLY_TYPES = [
  "dsaProblem",
  "resumeTemplate",
  "companyQuestion",
  "codingChallenge",
];

function getTypeOptions(subject) {
  if (subject === "placement") {
    return TYPES.filter((t) => PLACEMENT_ONLY_TYPES.includes(t.value));
  }
  return TYPES.filter((t) => !PLACEMENT_ONLY_TYPES.includes(t.value));
}

const emptyQuestion = () => ({
  questionText: "",
  options: ["", "", "", ""],
  correctAnswerIndex: 0,
});

const initialForm = {
  subject: "dsa",
  type: "note",
  title: "",
  url: "",
  previewUrl: "",
  size: "",
  module: "",
  moduleOrder: 0,
  subtopic: "",
  subtopicOrder: 0,
  source: "",
  time: "",
  difficulty: "Easy",
  duration: "",
  positiveMarks: 1,
  negativeMarks: 0.33,
  question: "",
  answer: "",
  body: "",
  questionBank: [],
};

const AdminContentFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState({});
  const [uploadError, setUploadError] = useState({});
    const [videoSource, setVideoSource] = useState("youtube");
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState("");

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading((u) => ({ ...u, video: true }));
    setUploadError((u) => ({ ...u, video: "" }));
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadVideoFile(formData);
      const mins = res.data.duration ? Math.max(1, Math.round(res.data.duration / 60)) : null;
      setForm((f) => ({
        ...f,
        url: res.data.url,
        time: f.time || (mins ? `${mins} min` : ""),
        title: f.title || file.name.replace(/\.[^/.]+$/, ""),
      }));
    } catch (err) {
      setUploadError((u) => ({
        ...u,
        video: err.response?.data?.message || "Video upload failed. Try again.",
      }));
    } finally {
      setUploading((u) => ({ ...u, video: false }));
    }
  };

  const handleNoteImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportMsg("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await extractNoteText(formData);
      setForm((f) => ({ ...f, body: res.data.text, title: f.title || res.data.title }));
      setImportMsg(`✓ Imported "${file.name}". Review the text below, then save.`);
    } catch (err) {
      setImportMsg(err.response?.data?.message || "Couldn't read that file.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };
  const location = useLocation();
  const [subjectOptions, setSubjectOptions] = useState([]);

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const res = await adminGetCourses();
        const opts = res.data.courses.map((c) => ({
          value: c.slug,
          label: `${c.icon} ${c.title}`,
        }));
        setSubjectOptions([
          ...opts,
          { value: "placement", label: "📌 Placement Hub (open to all)" },
        ]);
      } catch (err) {
        console.error("Failed to load courses:", err);
      }
    };
    loadCourses();
  }, []);

  // came from a course card's "＋ Content" button? pre-select that course
  useEffect(() => {
    const subj = location.state?.subject;
    if (subj && !isEditMode) {
      const validTypes = getTypeOptions(subj).map((t) => t.value);
      setForm((f) => ({
        ...f,
        subject: subj,
        type: validTypes.includes(f.type) ? f.type : validTypes[0],
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handleFileUpload = (field) => async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading((u) => ({ ...u, [field]: true }));
    setUploadError((u) => ({ ...u, [field]: "" }));
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadFile(formData);
      setForm((f) => ({
        ...f,
        [field]: res.data.url,
        size:
          field === "url"
            ? f.size || `${Math.round(res.data.size / 1024)} KB`
            : f.size,
      }));
    } catch (err) {
      setUploadError((u) => ({
        ...u,
        [field]: err.response?.data?.message || "Upload failed. Try again.",
      }));
    } finally {
      setUploading((u) => ({ ...u, [field]: false }));
    }
  };

  useEffect(() => {
    if (!isEditMode) return;
    const loadContent = async () => {
      try {
        const res = await getAllContentAdmin({});
        const item = res.data.content.find((c) => c._id === id);
        if (item) {
          setForm({ ...initialForm, ...item });
        } else {
          setError("Content not found.");
        }
      } catch (err) {
        setError("Failed to load content.");
      } finally {
        setLoading(false);
      }
    };
    loadContent();
  }, [id, isEditMode]);

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = { ...form };
      if (payload.type === "video" && !payload.url) {
        setError("Please add a video link or upload a video.");
        setSaving(false);
        return;
      }

      if (payload.type === "dsaProblem") {
        payload.subject = "dsa";
      } else if (PLACEMENT_ONLY_TYPES.includes(payload.type)) {
        payload.subject = "placement";
      }

      [
        "moduleOrder",
        "subtopicOrder",
        "duration",
        "positiveMarks",
        "negativeMarks",
      ].forEach((f) => {
        if (payload[f] === "") delete payload[f];
        else payload[f] = Number(payload[f]);
      });

      if (isEditMode) {
        await updateContent(id, payload);
      } else {
        await createContent(payload);
      }
      navigate("/admin/content");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save content.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="adminPage">
          <p className="adminPage__empty">Loading...</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="adminPage">
        <div className="adminPage__header">
          <div className="adminPage__headerRow">
            <h1 className="adminPage__title">
              {isEditMode ? "Edit Content" : "Add Content"}
            </h1>
            <button
              type="button"
              className="btnGhost"
              onClick={() => navigate("/admin/content")}
            >
              ← Back to list
            </button>
          </div>
        </div>
        <AdminTabs />

        {error && <p className="adminFormError">{error}</p>}

        <form className="adminForm" onSubmit={handleSubmit}>
          <div className="adminFormRow">
            <div className="adminFormField">
              <label>Subject</label>
              <Dropdown
                value={form.subject}
                onChange={(val) => {
                  const validTypes = getTypeOptions(val).map((t) => t.value);
                  setForm((f) => ({
                    ...f,
                    subject: val,
                    type: validTypes.includes(f.type) ? f.type : validTypes[0],
                  }));
                }}
                options={subjectOptions}
              />
            </div>
            <div className="adminFormField">
              <label>Content Type {isEditMode && "(locked)"}</label>
              <Dropdown
                value={form.type}
                onChange={(val) => setForm((f) => ({ ...f, type: val }))}
                options={getTypeOptions(form.subject)}
              />
            </div>
          </div>

          {form.type !== "interviewQuestion" && (
                         <div className="adminFormField adminFormField--full">
                <label>Video source</label>
                <div className="lh-chipRow" style={{ marginTop: 0, marginBottom: 10 }}>
                  <button
                    type="button"
                    className={`lh-chip ${videoSource === "youtube" ? "lh-chip--active" : ""}`}
                    onClick={() => setVideoSource("youtube")}
                  >
                    ▶ YouTube / video link
                  </button>
                  <button
                    type="button"
                    className={`lh-chip ${videoSource === "upload" ? "lh-chip--active" : ""}`}
                    onClick={() => setVideoSource("upload")}
                  >
                    ⬆ Upload from my computer
                  </button>
                </div>
                {videoSource === "youtube" ? (
                  <input
                    className="input"
                    value={form.url}
                    onChange={handleChange("url")}
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                ) : (
                  <FileDropzone
                    onFileSelected={handleVideoUpload}
                    uploading={!!uploading.video}
                    uploadError={uploadError.video}
                    uploadedUrl={form.url}
                    onClear={() => setForm((f) => ({ ...f, url: "" }))}
                    accept="video/mp4,video/webm,video/quicktime"
                    label="Drag & drop your video (MP4, WebM, MOV, up to 100 MB)"
                  />
                )}
              </div>
          )}

          {["note", "pdf", "interviewQuestion"].includes(form.type) && (
            <div className="adminFormRow">
              <div className="adminFormField">
                <label>Module</label>
                <input
                  className="input"
                  value={form.module}
                  onChange={handleChange("module")}
                  placeholder="e.g. Module 1: Arrays & Strings"
                />
              </div>
              <div className="adminFormField">
                <label>Module Order</label>
                <input
                  className="input"
                  type="number"
                  value={form.moduleOrder}
                  onChange={handleChange("moduleOrder")}
                />
              </div>
            </div>
          )}

          {["note", "pdf", "interviewQuestion"].includes(form.type) && (
            <div className="adminFormRow">
              <div className="adminFormField">
                <label>Subtopic</label>
                <input
                  className="input"
                  value={form.subtopic}
                  onChange={handleChange("subtopic")}
                  placeholder="e.g. Array Basics"
                />
              </div>
              <div className="adminFormField">
                <label>Subtopic Order</label>
                <input
                  className="input"
                  type="number"
                  value={form.subtopicOrder}
                  onChange={handleChange("subtopicOrder")}
                />
              </div>
            </div>
          )}

                    {form.type === "note" && (
            <div className="adminFormField adminFormField--full">
              <label>Body (full reading content)</label>
              <div className="importRow">
                <label className="importBtn">
                  📄 Import from PDF / Word file
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={handleNoteImport}
                    disabled={importing}
                    hidden
                  />
                </label>
                {importing && <span className="importMsg">Reading file…</span>}
                {importMsg && !importing && <span className="importMsg">{importMsg}</span>}
              </div>
              <textarea
                value={form.body || ""}
                onChange={handleChange("body")}
                rows={14}
              />
            </div>
          )}

          {form.type === "pdf" && (
            <>
              <div className="adminFormRow">
                <div className="adminFormField">
                  <label>File Size (display text)</label>
                  <input
                    className="input"
                    value={form.size}
                    onChange={handleChange("size")}
                    placeholder="e.g. 4 KB"
                  />
                </div>
              </div>
              <div className="adminFormField adminFormField--full">
                <label>PDF File</label>
                <FileDropzone
                  onFileSelected={handleFileUpload("url")}
                  uploading={!!uploading.url}
                  uploadError={uploadError.url}
                  uploadedUrl={form.url}
                  onClear={() => setForm((f) => ({ ...f, url: "" }))}
                  accept="application/pdf"
                  label="Drag & drop your PDF here"
                />
              </div>
            </>
          )}

          {form.type === "resource" && (
            <>
              <div className="adminFormField adminFormField--full">
                <label>Source (e.g. GeeksforGeeks)</label>
                <input
                  className="input"
                  value={form.source}
                  onChange={handleChange("source")}
                />
              </div>
              <div className="adminFormField adminFormField--full">
                <label>URL</label>
                <input
                  className="input"
                  value={form.url}
                  onChange={handleChange("url")}
                />
              </div>
            </>
          )}

          {form.type === "dsaProblem" && (
            <>
              <div className="adminFormField adminFormField--full">
                <label>Topic</label>
                <input
                  className="input"
                  value={form.module}
                  onChange={handleChange("module")}
                  placeholder="e.g. Arrays"
                />
              </div>
              <div className="adminFormRow">
                <div className="adminFormField">
                  <label>Difficulty</label>
                  <Dropdown
                    value={form.difficulty}
                    onChange={(val) =>
                      setForm((f) => ({ ...f, difficulty: val }))
                    }
                    options={[
                      { value: "Easy", label: "Easy" },
                      { value: "Medium", label: "Medium" },
                      { value: "Hard", label: "Hard" },
                    ]}
                  />
                </div>
              </div>
              <div className="adminFormField adminFormField--full">
                <label>Problem URL (LeetCode / GFG link)</label>
                <input
                  className="input"
                  value={form.url}
                  onChange={handleChange("url")}
                  placeholder="https://leetcode.com/problems/..."
                />
              </div>
            </>
          )}
          {form.type === "codingChallenge" && (
            <>
              <div className="adminFormRow">
                <div className="adminFormField">
                  <label>Difficulty</label>
                  <Dropdown
                    value={form.difficulty}
                    onChange={(val) =>
                      setForm((f) => ({ ...f, difficulty: val }))
                    }
                    options={[
                      { value: "Easy", label: "Easy" },
                      { value: "Medium", label: "Medium" },
                      { value: "Hard", label: "Hard" },
                    ]}
                  />
                </div>
                <div className="adminFormField">
                  <label>Points</label>
                  <input
                    className="input"
                    type="number"
                    value={form.points || 20}
                    onChange={handleChange("points")}
                  />
                </div>
              </div>
              <div className="adminFormField adminFormField--full">
                <label>Problem URL (LeetCode / GFG / HackerRank link)</label>
                <input
                  className="input"
                  value={form.url}
                  onChange={handleChange("url")}
                  placeholder="https://leetcode.com/problems/..."
                />
              </div>
            </>
          )}

          {form.type === "resumeTemplate" && (
            <>
              <div className="adminFormField adminFormField--full">
                <label>Preview Image</label>
                <FileDropzone
                  onFileSelected={handleFileUpload("previewUrl")}
                  uploading={!!uploading.previewUrl}
                  uploadError={uploadError.previewUrl}
                  uploadedUrl={form.previewUrl}
                  onClear={() => setForm((f) => ({ ...f, previewUrl: "" }))}
                  accept="image/*"
                  label="Drag & drop a preview image"
                />
              </div>
              <div className="adminFormField adminFormField--full">
                <label>Downloadable File</label>
                <FileDropzone
                  onFileSelected={handleFileUpload("url")}
                  uploading={!!uploading.url}
                  uploadError={uploadError.url}
                  uploadedUrl={form.url}
                  onClear={() => setForm((f) => ({ ...f, url: "" }))}
                  accept="application/pdf"
                  label="Drag & drop the template file"
                />
              </div>
            </>
          )}

          {form.type === "companyQuestion" && (
            <>
              <div className="adminFormRow">
                <div className="adminFormField">
                  <label>Company</label>
                  <input
                    className="input"
                    value={form.module}
                    onChange={handleChange("module")}
                    placeholder="e.g. Amazon"
                  />
                </div>
                <div className="adminFormField">
                  <label>Round</label>
                  <Dropdown
                    value={form.subtopic}
                    onChange={(val) =>
                      setForm((f) => ({ ...f, subtopic: val }))
                    }
                    options={[
                      { value: "OA", label: "OA" },
                      { value: "Technical", label: "Technical" },
                      { value: "HR", label: "HR" },
                    ]}
                  />
                </div>
              </div>
              <div className="adminFormField adminFormField--full">
                <label>Questions PDF</label>
                <FileDropzone
                  onFileSelected={handleFileUpload("url")}
                  uploading={!!uploading.url}
                  uploadError={uploadError.url}
                  uploadedUrl={form.url}
                  onClear={() => setForm((f) => ({ ...f, url: "" }))}
                  accept="application/pdf"
                  label="Drag & drop the questions PDF"
                />
              </div>
            </>
          )}
          {form.type === "video" && (
            <>
              <div className="adminFormField adminFormField--full">
                <label>Video link (YouTube link or direct video URL)</label>
                <input
                  className="input"
                  value={form.url}
                  onChange={handleChange("url")}
                  placeholder="https://www.youtube.com/watch?v=..."
                  required
                />
              </div>
              <div className="adminFormRow">
                <div className="adminFormField">
                  <label>Module / Section</label>
                  <input
                    className="input"
                    value={form.module}
                    onChange={handleChange("module")}
                    placeholder="e.g. Module 1: Arrays"
                  />
                </div>
                <div className="adminFormField">
                  <label>Video length</label>
                  <input
                    className="input"
                    value={form.time}
                    onChange={handleChange("time")}
                    placeholder="e.g. 12 min"
                  />
                </div>
              </div>
              <div className="adminFormField adminFormField--full">
                <label>Description (optional)</label>
                <textarea
                  value={form.body}
                  onChange={handleChange("body")}
                  rows={3}
                  placeholder="What will students learn in this video?"
                />
              </div>
            </>
          )}
          {form.type === "interviewQuestion" && (
            <>
              <div className="adminFormField adminFormField--full">
                <label>Question</label>
                <textarea
                  value={form.question}
                  onChange={handleChange("question")}
                  rows={2}
                  required
                />
              </div>
              <div className="adminFormField adminFormField--full">
                <label>Answer</label>
                <textarea
                  value={form.answer}
                  onChange={handleChange("answer")}
                  rows={6}
                  required
                />
              </div>
            </>
          )}

          {["quiz", "mcq", "mockTest"].includes(form.type) && (
            <>
              {["quiz", "mcq"].includes(form.type) &&
                form.subject === "aptitude" && (
                  <div className="adminFormField adminFormField--full">
                    <label>
                      Topic (e.g. Quantitative, Logical Reasoning, Verbal
                      Ability, Data Interpretation)
                    </label>
                    <input
                      className="input"
                      value={form.module}
                      onChange={handleChange("module")}
                      placeholder="e.g. Quantitative"
                    />
                  </div>
                )}
              <div className="adminFormRow">
                <div className="adminFormField">
                  <label>Time (display text)</label>
                  <input
                    className="input"
                    value={form.time}
                    onChange={handleChange("time")}
                    placeholder="e.g. 10 min"
                  />
                </div>
                {form.type !== "mockTest" && (
                  <div className="adminFormField">
                    <label>Difficulty</label>
                    <Dropdown
                      value={form.difficulty}
                      onChange={(val) =>
                        setForm((f) => ({ ...f, difficulty: val }))
                      }
                      options={[
                        { value: "Easy", label: "Easy" },
                        { value: "Medium", label: "Medium" },
                        { value: "Hard", label: "Hard" },
                      ]}
                    />
                  </div>
                )}
              </div>

              {form.type === "mockTest" && (
                <div className="adminFormRow">
                  <div className="adminFormField">
                    <label>Duration (minutes)</label>
                    <input
                      className="input"
                      type="number"
                      value={form.duration}
                      onChange={handleChange("duration")}
                    />
                  </div>
                  <div className="adminFormField">
                    <label>Positive Marks</label>
                    <input
                      className="input"
                      type="number"
                      step="0.01"
                      value={form.positiveMarks}
                      onChange={handleChange("positiveMarks")}
                    />
                  </div>
                  <div className="adminFormField">
                    <label>Negative Marks</label>
                    <input
                      className="input"
                      type="number"
                      step="0.01"
                      value={form.negativeMarks}
                      onChange={handleChange("negativeMarks")}
                    />
                  </div>
                </div>
              )}

              <QuestionBankEditor
                questions={form.questionBank}
                onChange={(qs) => setForm((f) => ({ ...f, questionBank: qs }))}
              />
            </>
          )}

          <div className="adminFormActions">
            <button type="submit" className="btnPrimary" disabled={saving}>
              {saving
                ? "Saving..."
                : isEditMode
                  ? "Save Changes"
                  : "Create Content"}
            </button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
};

function FileDropzone({
  onFileSelected,
  uploading,
  uploadError,
  uploadedUrl,
  onClear,
  accept = "application/pdf",
  label = "Drag & drop your PDF here",
}) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState("");
  const inputRef = useRef(null);

  const handleDrag = (e, active) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(active);
  };

  const runUpload = (file) => {
    if (!file) return;
    setFileName(file.name);
    onFileSelected({ target: { files: [file] } });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) runUpload(file);
  };

  const handleBrowse = (e) => {
    const file = e.target.files?.[0];
    runUpload(file);
  };

  if (uploadedUrl && !uploading) {
    return (
      <div className="dropzone dropzone--success">
        <div className="dropzone__icon dropzone__icon--success">✓</div>
        <div className="dropzone__text">
          <p className="dropzone__filename">{fileName || "File uploaded"}</p>
          <a
            href={uploadedUrl}
            target="_blank"
            rel="noreferrer"
            className="dropzone__link"
          >
            View file
          </a>
        </div>
        <button type="button" className="dropzone__clearBtn" onClick={onClear}>
          Replace
        </button>
      </div>
    );
  }

  return (
    <div
      className={`dropzone ${dragActive ? "dropzone--active" : ""}`}
      onDragEnter={(e) => handleDrag(e, true)}
      onDragOver={(e) => handleDrag(e, true)}
      onDragLeave={(e) => handleDrag(e, false)}
      onDrop={handleDrop}
      onClick={() => !uploading && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleBrowse}
        disabled={uploading}
        style={{ display: "none" }}
      />

      {uploading ? (
        <>
          <div className="dropzone__spinner" />
          <p className="dropzone__mainText">Uploading {fileName}…</p>
        </>
      ) : (
        <>
          <div className="dropzone__icon">⬆</div>
          <p className="dropzone__mainText">{label}</p>
          <p className="dropzone__subText">or click to browse — max 10MB</p>
        </>
      )}

      {uploadError && <p className="dropzone__error">{uploadError}</p>}
    </div>
  );
}

function QuestionBankEditor({ questions, onChange }) {
  const addQuestion = () => {
    onChange([...questions, emptyQuestion()]);
  };

  const updateQuestion = (index, field, value) => {
    const next = [...questions];
    next[index] = { ...next[index], [field]: value };
    onChange(next);
  };

  const updateOption = (qIndex, optIndex, value) => {
    const next = [...questions];
    const opts = [...next[qIndex].options];
    opts[optIndex] = value;
    next[qIndex] = { ...next[qIndex], options: opts };
    onChange(next);
  };

  const removeQuestion = (index) => {
    onChange(questions.filter((_, i) => i !== index));
  };

  return (
    <div className="adminFormField adminFormField--full">
      <label>Question Bank ({questions.length} questions)</label>
      <div className="questionBankList">
        {questions.map((q, qIndex) => (
          <div key={qIndex} className="questionBankItem">
            <div className="questionBankItem__header">
              <span>Question {qIndex + 1}</span>
              <button
                type="button"
                className="btnGhost adminBtnDelete"
                onClick={() => removeQuestion(qIndex)}
              >
                Remove
              </button>
            </div>
            <textarea
              placeholder="Question text"
              value={q.questionText}
              onChange={(e) =>
                updateQuestion(qIndex, "questionText", e.target.value)
              }
              rows={2}
            />
            <div className="questionBankItem__options">
              {q.options.map((opt, optIndex) => (
                <div key={optIndex} className="questionBankItem__optionRow">
                  <input
                    type="radio"
                    name={`correct-${qIndex}`}
                    checked={q.correctAnswerIndex === optIndex}
                    onChange={() =>
                      updateQuestion(qIndex, "correctAnswerIndex", optIndex)
                    }
                  />
                  <input
                    className="input"
                    placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                    value={opt}
                    onChange={(e) =>
                      updateOption(qIndex, optIndex, e.target.value)
                    }
                  />
                </div>
              ))}
            </div>
            <p className="questionBankItem__hint">
              Select the radio button next to the correct answer.
            </p>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btnGhost adminAddQuestionBtn"
        onClick={addQuestion}
      >
        + Add Question
      </button>
    </div>
  );
}

export default AdminContentFormPage;
