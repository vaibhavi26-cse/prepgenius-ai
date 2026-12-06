import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, FileText, Lightbulb } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import { analyzeResume } from '../services/api';
import '../styles/ResumeAnalyzerPage.css';

const RING_RADIUS = 70;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const ScoreRing = ({ score }) => {
  const offset = RING_CIRCUMFERENCE - (score / 100) * RING_CIRCUMFERENCE;
  return (
    <svg width="170" height="170" viewBox="0 0 170 170" className="scoreRing">
      <defs>
        <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <circle cx="85" cy="85" r={RING_RADIUS} fill="none" stroke="rgba(120,100,80,0.15)" strokeWidth="12" />
      <circle
        cx="85" cy="85" r={RING_RADIUS} fill="none"
        stroke="url(#scoreGradient)" strokeWidth="12" strokeLinecap="round"
        strokeDasharray={RING_CIRCUMFERENCE}
        strokeDashoffset={offset}
        transform="rotate(-90 85 85)"
        className="scoreRing__progress"
      />
      <text x="85" y="80" textAnchor="middle" className="scoreRing__value">{score}</text>
      <text x="85" y="102" textAnchor="middle" className="scoreRing__max">/100</text>
    </svg>
  );
};

const statusClass = (status) => {
  if (['Good', 'Excellent', 'Match'].includes(status)) return 'statPill__value--success';
  if (status === 'Fair') return 'statPill__value--warning';
  return 'statPill__value--danger';
};

const ResumeAnalyzerPage = () => {
  const [stage, setStage] = useState('idle'); // idle | scanning | results
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const runAnalysis = async (file) => {
    if (!jobDescription.trim()) {
      setError('Please paste the job description first.');
      return;
    }
    setError('');
    setFileName(file?.name || 'resume.pdf');
    setStage('scanning');

    try {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('jobDescription', jobDescription);

      const res = await analyzeResume(formData);
      setResult(res.data.result);
      setStage('results');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong analyzing your resume.');
      setStage('idle');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) runAnalysis(file);
  };

  const handleBrowseClick = () => {
    if (!jobDescription.trim()) {
      setError('Please paste the job description first.');
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) runAnalysis(file);
  };

  const handleReset = () => {
    setStage('idle');
    setResult(null);
    setFileName('');
    setError('');
  };

  return (
    <MainLayout>
      <div className="resumeAnalyzerPage">
        <div className="resumeAnalyzerPage__header">
          <h1 className="heading">AI Resume Analyzer</h1>
          <p className="text-secondary">Paste the job description, then upload your resume for a tailored ATS score and gap analysis.</p>
        </div>

        {stage === 'idle' && (
          <>
            <div className="jdInput glassCard">
  <div className="jdInput__labelRow">
    <label className="jdInput__label" htmlFor="jobDescription">
      <FileText size={16} /> Target Job Description
    </label>
    <span className="jdInput__count">{jobDescription.length} characters</span>
  </div>
  <textarea
    id="jobDescription"
    className="jdInput__textarea"
    placeholder="Paste the job description you're applying for…"
    value={jobDescription}
    onChange={(e) => setJobDescription(e.target.value)}
    rows={6}
  />
</div>

            {error && <p className="resumeAnalyzerPage__error">{error}</p>}

            <div
              className={`uploadZone glassCard ${dragOver ? 'uploadZone--dragOver' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={handleBrowseClick}
              role="button"
              tabIndex={0}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx"
                className="uploadZone__input"
                onChange={handleFileSelect}
              />
              <div className="uploadZone__icon">
                <UploadCloud size={32} />
              </div>
              <p className="uploadZone__title">Drag & drop your resume here, or click to browse</p>
              <p className="uploadZone__hint">Supports PDF, DOCX — up to 5MB</p>
            </div>
          </>
        )}

        {stage === 'scanning' && (
          <div className="scanningState glassCard">
            <div className="scanningState__docWrap">
              <FileText size={56} className="scanningState__docIcon" />
              <div className="scanningState__scanLine" />
            </div>
            <p className="scanningState__text">Analyzing "{fileName}"…</p>
          </div>
        )}

        {stage === 'results' && result && (
          <div className="resultsState">
            <div className="resultsState__top">
              <div className="resultsState__scoreCard glassCard">
                <ScoreRing score={result.atsScore} />
                <span className="resultsState__scoreLabel">ATS Score</span>
              </div>

              <div className="resultsState__breakdown">
                <div className="statPill glassCard">
                  <span className="statPill__label">Skills</span>
                  <span className={`statPill__value ${statusClass(result.skills)}`}>{result.skills}</span>
                </div>
                <div className="statPill glassCard">
                  <span className="statPill__label">Format</span>
                  <span className={`statPill__value ${statusClass(result.format)}`}>{result.format}</span>
                </div>
                <div className="statPill glassCard">
                  <span className="statPill__label">Keywords</span>
                  <span className={`statPill__value ${statusClass(result.keywords)}`}>{result.keywords}</span>
                </div>
              </div>
            </div>


            {result.match && (
              <div className="resultsState__card glassCard rmx">
                <h2 className="resultsState__cardTitle">Job match analysis</h2>
                <div className="rmx__nums">
                  <div><b>{Math.round(result.match.coverage)}%</b><small>Required skills you have</small></div>
                  <div><b>{Math.round(result.match.similarity * 100)}%</b><small>How close your resume words are to the job</small></div>
                  <div><b>{result.scoreSource}</b><small>Checked by</small></div>
                </div>
                {result.match.matched.length > 0 && (
                  <>
                    <p className="rmx__label">You have</p>
                    <div className="rmx__chips">{result.match.matched.map((k) => <span key={k} className="rmx__chip rmx__chip--ok">{k}</span>)}</div>
                  </>
                )}
                {result.match.missing.length > 0 && (
                  <>
                    <p className="rmx__label">Missing from your resume</p>
                    <div className="rmx__chips">{result.match.missing.map((k) => <span key={k} className="rmx__chip rmx__chip--bad">{k}</span>)}</div>
                  </>
                )}
              </div>
            )}

            {result.breakdown && (
              <div className="resultsState__card glassCard rmx">
                <h2 className="resultsState__cardTitle">How your score is calculated</h2>
                {[
                  ['Keyword match (40%)', result.breakdown.keywordMatch],
                  ['Sections present (20%)', result.breakdown.sections],
                  ['Measurable impact (20%)', result.breakdown.impact],
                  ['Contact details (10%)', result.breakdown.contact],
                  ['Length (10%)', result.breakdown.length],
                ].map(([label, v]) => (
                  <div key={label} className="rmx__bar">
                    <div className="rmx__barTop"><span>{label}</span><b>{v}</b></div>
                    <div className="rmx__track"><div className="rmx__fill" style={{ width: `${v}%` }} /></div>
                  </div>
                ))}
              </div>
            )}

            {result.learn?.length > 0 && (
              <div className="resultsState__card glassCard rmx">
                <h2 className="resultsState__cardTitle">Learn the missing skills on PrepGenius</h2>
                {result.learn.map((l) => (
                  <button key={l.id} className="rmx__learn" onClick={() => navigate('/learning', { state: { openCourse: l.subject, contentId: l.id, type: l.type } })}>
                    <span>{l.type === 'video' ? '🎬' : '📝'} {l.title}</span>
                    <small>{l.subject}</small>
                  </button>
                ))}
              </div>
            )}

            <div className="resultsState__bottom">
              <div className="resultsState__card glassCard">
                <h2 className="resultsState__cardTitle">Suggestions</h2>
                <ul className="suggestionList">
                  {result.suggestions.map((s, i) => (
                    <li key={i} className="suggestionList__item" style={{ animationDelay: `${i * 80}ms` }}>
                      <Lightbulb size={16} className="suggestionList__icon" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="resultsState__card glassCard">
                <h2 className="resultsState__cardTitle">Keyword Gaps</h2>
                <div className="keywordGapList">
                  {result.keywordGaps.map((k) => (
                    <span key={k} className="keywordGapChip">{k}</span>
                  ))}
                </div>
              </div>
            </div>

            <button className="btnGhost" onClick={handleReset}>Analyze a different resume</button>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default ResumeAnalyzerPage;