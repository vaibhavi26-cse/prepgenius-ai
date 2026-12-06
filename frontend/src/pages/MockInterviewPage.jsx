import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Square, CheckCircle2, AlertTriangle, PhoneOff } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import { startInterview, nextInterviewTurn, analyzeInterview } from '../services/api';
import '../styles/MockInterviewPage.css';

const subjects = [
  { id: 'dsa', label: 'DSA', accent: 'orange' },
  { id: 'oops', label: 'OOPS', accent: 'purple' },
  { id: 'dbms', label: 'DBMS', accent: 'cyan' },
  { id: 'os', label: 'OS', accent: 'red' },
  { id: 'cn', label: 'CN', accent: 'blue' },
  { id: 'aptitude', label: 'Aptitude', accent: 'amber' },
  { id: 'interview', label: 'Interview Prep', accent: 'pink' },
  { id: 'webdev', label: 'Web Development', accent: 'green' },
];

const difficulties = [
  { id: 'easy', label: 'Easy', color: 'success' },
  { id: 'medium', label: 'Medium', color: 'warning' },
  { id: 'hard', label: 'Hard', color: 'danger' },
];

const TOTAL_INTERVIEW_SECONDS = 8 * 60; // 8-minute hard cap

const getSpeechRecognition = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  return SR ? new SR() : null;
};

const speak = (text, onEnd) => {
  if (!window.speechSynthesis) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.onend = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
};

const Waveform = ({ active, count = 24 }) => {
  const [heights, setHeights] = useState(Array(count).fill(8));
  const intervalRef = useRef(null);

  useEffect(() => {
    if (active) {
      intervalRef.current = setInterval(() => {
        setHeights(Array.from({ length: count }, () => 6 + Math.random() * 34));
      }, 90);
    } else {
      clearInterval(intervalRef.current);
      setHeights(Array(count).fill(8));
    }
    return () => clearInterval(intervalRef.current);
  }, [active, count]);

  return (
    <div className="waveform">
      {heights.map((h, i) => (
        <span key={i} className="waveform__bar" style={{ height: `${h}px` }} />
      ))}
    </div>
  );
};

const MockInterviewPage = () => {
  const navigate = useNavigate();
  const [stage, setStage] = useState('subject'); // subject | difficulty | interview | analyzing | results
  const [subject, setSubject] = useState(null);
  const [difficulty, setDifficulty] = useState(null);

  const [conversation, setConversation] = useState([]); // [{ role: 'assistant'|'user', content }]
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [waitingForAI, setWaitingForAI] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TOTAL_INTERVIEW_SECONDS);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);

  const recognitionRef = useRef(null);
  const conversationEndRef = useRef(null);

  useEffect(() => {
    if (!getSpeechRecognition()) setSpeechSupported(false);
  }, []);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  const endInterview = useCallback(async (finalHistory) => {
    window.speechSynthesis?.cancel();
    recognitionRef.current?.stop();
    setIsListening(false);
    setStage('analyzing');
    try {
      const res = await analyzeInterview(subject.id, difficulty.id, finalHistory);
      setResult(res.data.result);
      setStage('results');
  } catch (err) {
      const data = err?.response?.data;
      if (data?.quotaExceeded) {
        setError(data.message || 'Daily AI usage limit reached. Please try again later.');
      } else {
        setError('Failed to generate your results. Please try again.');
      }
      setStage('results');
      setResult(null);
    }
  }, [subject, difficulty]);

  // Countdown timer — hard cap safeguard
  useEffect(() => {
    if (stage !== 'interview') return;
    if (timeLeft <= 0) {
      endInterview(conversation);
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [stage, timeLeft, conversation, endInterview]);

  const startTheInterview = async () => {
    setError('');
    setConversation([]);
    setTimeLeft(TOTAL_INTERVIEW_SECONDS);
    setStage('interview');
    setWaitingForAI(true);
    try {
      const res = await startInterview(subject.id, difficulty.id);
      const firstMsg = res.data.message;
      setConversation([{ role: 'assistant', content: firstMsg }]);
      setWaitingForAI(false);
      setAiSpeaking(true);
      speak(firstMsg, () => setAiSpeaking(false));
    } catch (err) {
      const data = err?.response?.data;
      if (data?.quotaExceeded) {
        setError(data.message || 'Daily AI usage limit reached. Please try again later.');
      } else {
        setError('Failed to start the interview. Please try again.');
      }
      setWaitingForAI(false);
      setStage('difficulty');
    }
  };

  const startListening = () => {
  const recognition = getSpeechRecognition();
  if (!recognition) {
    setError('Voice input is not supported in this browser. Try Chrome or Edge.');
    return;
  }
  recognitionRef.current = recognition;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  let finalTranscript = '';
  let interimTranscript = '';

  recognition.onresult = (event) => {
    interimTranscript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalTranscript += text + ' ';
      else interimTranscript += text;
    }
    setLiveTranscript(finalTranscript + interimTranscript);
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    setIsListening(false);
  };

  recognition.onend = () => {
    setIsListening(false);
    const captured = (finalTranscript + interimTranscript).trim();
    if (captured) {
      handleUserAnswer(captured);
    } else {
      setError('No speech detected. Please try again.');
    }
    finalTranscript = '';
    interimTranscript = '';
  };

  recognition.start();
  setIsListening(true);
  setLiveTranscript('');
  setError('');
};

  const stopListening = () => {
    recognitionRef.current?.stop();
  };

  const handleUserAnswer = async (answerText) => {
    const updatedHistory = [...conversation, { role: 'user', content: answerText }];
    setConversation(updatedHistory);
    setLiveTranscript('');
    setWaitingForAI(true);

    try {
      const res = await nextInterviewTurn(subject.id, difficulty.id, conversation, answerText);
      const { action, message } = res.data;

      const withAI = [...updatedHistory, { role: 'assistant', content: message }];
      setConversation(withAI);
      setWaitingForAI(false);

      if (action === 'end') {
        setAiSpeaking(true);
        speak(message, () => {
          setAiSpeaking(false);
          endInterview(withAI);
        });
      } else {
        setAiSpeaking(true);
        speak(message, () => setAiSpeaking(false));
      }
   } catch (err) {
      const data = err?.response?.data;
      if (data?.quotaExceeded) {
        setError(data.message || 'Daily AI usage limit reached. Please try again later.');
      } else {
        setError('Something went wrong getting the next question.');
      }
      setWaitingForAI(false);
    }
  };
  const handleEndEarly = () => {
    endInterview(conversation);
  };

  const handleRestart = () => {
    setSubject(null);
    setDifficulty(null);
    setConversation([]);
    setResult(null);
    setError('');
    setStage('subject');
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const lastAssistantMsg = [...conversation].reverse().find((m) => m.role === 'assistant')?.content;

  return (
    <MainLayout>
      <div className="mockInterviewPage">
        <div className="mockInterviewPage__header">
          <h1 className="heading">AI Mock Interview</h1>
          <p className="text-secondary">A live, spoken interview conversation — powered by AI.</p>
        </div>

        {!speechSupported && stage === 'subject' && (
          <p className="mockInterviewPage__error">
            Voice input isn't supported in this browser. Please use Chrome or Edge for the full experience.
          </p>
        )}

        <div key={stage} className="mockInterviewPage__stage glassCard">
          {stage === 'subject' && (
            <>
              <h2 className="mockInterviewPage__stageTitle">Select a Subject</h2>
              <div className="subjectGrid">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    className={`subjectChip subjectChip--${s.accent} ${subject?.id === s.id ? 'subjectChip--selected' : ''}`}
                    onClick={() => setSubject(s)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <button
                className="btnPrimary mockInterviewPage__continueBtn"
                disabled={!subject}
                onClick={() => setStage('difficulty')}
              >
                Continue
              </button>
            </>
          )}

          {stage === 'difficulty' && (
            <>
              <h2 className="mockInterviewPage__stageTitle">Select Difficulty</h2>
              <div className="difficultyRow">
                {difficulties.map((d) => (
                  <button
                    key={d.id}
                    className={`difficultyCard difficultyCard--${d.color} ${difficulty?.id === d.id ? 'difficultyCard--selected' : ''}`}
                    onClick={() => setDifficulty(d)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              {error && <p className="mockInterviewPage__error">{error}</p>}
              <div className="mockInterviewPage__actionsRow">
                <button className="btnGhost" onClick={() => setStage('subject')}>Back</button>
                <button className="btnPrimary" disabled={!difficulty} onClick={startTheInterview}>
                  Start Interview
                </button>
              </div>
            </>
          )}

          {stage === 'interview' && (
            <>
              <div className="mockInterviewPage__timerBar">
                <span className="mockInterviewPage__timerText">
                  {minutes}:{seconds.toString().padStart(2, '0')} remaining
                </span>
                <button className="endInterviewBtn" onClick={handleEndEarly}>
                  <PhoneOff size={14} /> End Interview
                </button>
              </div>

              <div className="conversationLog">
                {conversation.map((msg, i) => (
                  <div key={i} className={`conversationLog__bubble conversationLog__bubble--${msg.role}`}>
                    <span className="conversationLog__speaker">
                      {msg.role === 'assistant' ? 'Interviewer' : 'You'}
                    </span>
                    <p>{msg.content}</p>
                  </div>
                ))}
                {isListening && liveTranscript && (
                  <div className="conversationLog__bubble conversationLog__bubble--user conversationLog__bubble--live">
                    <span className="conversationLog__speaker">You (speaking…)</span>
                    <p>{liveTranscript}</p>
                  </div>
                )}
                <div ref={conversationEndRef} />
              </div>

              {error && <p className="mockInterviewPage__error">{error}</p>}

              <div className="mockInterviewPage__interviewControls">
                {aiSpeaking && <span className="statusPill statusPill--speaking">AI is speaking…</span>}
                {waitingForAI && !aiSpeaking && <span className="statusPill statusPill--thinking">Thinking…</span>}
                <Waveform active={isListening} />
                <button
                  className={`recordBtn ${isListening ? 'recordBtn--active' : ''}`}
                  onClick={isListening ? stopListening : startListening}
                  disabled={aiSpeaking || waitingForAI}
                  aria-label={isListening ? 'Stop answering' : 'Start answering'}
                >
                  {isListening ? <Square size={20} /> : <Mic size={20} />}
                </button>
              </div>
              <p className="mockInterviewPage__hint">
                {isListening ? 'Listening — tap to stop when you\'re done answering' : 'Tap the mic to answer'}
              </p>
            </>
          )}

          {stage === 'analyzing' && (
            <div className="analyzingState">
              <div className="analyzingState__pulse" />
              <p className="mockInterviewPage__qCount">Analyzing your interview…</p>
            </div>
          )}

          {stage === 'results' && (
            <div className="resultsPanel">
              {!result && <p className="mockInterviewPage__error">{error || 'No results available.'}</p>}

              {result && (
                <>
                  <div className="resultsPanel__scoreWrap">
                    <svg width="150" height="150" viewBox="0 0 150 150">
                      <defs>
                        <linearGradient id="confGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#8B5CF6" />
                          <stop offset="100%" stopColor="#06B6D4" />
                        </linearGradient>
                      </defs>
                      <circle cx="75" cy="75" r="62" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                      <circle
                        cx="75" cy="75" r="62" fill="none" stroke="url(#confGradient)" strokeWidth="10"
                        strokeLinecap="round" strokeDasharray={2 * Math.PI * 62}
                        strokeDashoffset={2 * Math.PI * 62 * (1 - result.confidenceScore / 100)}
                        transform="rotate(-90 75 75)"
                      />
                      <text x="75" y="82" textAnchor="middle" className="scoreRing__value">{result.confidenceScore}%</text>
                    </svg>
                    <span className="resultsPanel__scoreLabel">Confidence Score</span>
                  </div>

                  <div className="resultsPanel__columns">
                    <div className="resultsPanel__col">
                      <h3 className="resultsPanel__colTitle">Strengths</h3>
                      <ul className="resultsPanel__list">
                        {result.strengths.map((s, i) => (
                          <li key={i}><CheckCircle2 size={16} className="resultsPanel__iconGood" /> {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="resultsPanel__col">
                      <h3 className="resultsPanel__colTitle">Weaknesses</h3>
                      <ul className="resultsPanel__list">
                        {result.weaknesses.map((w, i) => (
                          <li key={i}><AlertTriangle size={16} className="resultsPanel__iconWarn" /> {w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="resultsPanel__suggestions">
                    <h3 className="resultsPanel__colTitle">Improvement Suggestions</h3>
                    <ul className="suggestionList">
                      {result.suggestions.map((s, i) => (
                        <li key={i} className="suggestionList__item">{s}</li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              <div className="mockInterviewPage__actionsRow">
                <button className="btnGhost" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
                <button className="btnPrimary" onClick={handleRestart}>Try Another Interview</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default MockInterviewPage;