from typing import List

import joblib
import pandas as pd
import pandas as pd
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="PrepGenius ML Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the trained model once, when the service starts
bundle = joblib.load(Path(__file__).parent / "models" / "weak_topic.joblib")
weak_model = bundle["model"]
FEATURES = bundle["features"]


class TopicStats(BaseModel):
    topic: str
    accuracy: float
    attempts: int = 1
    avg_time_sec: float = 60
    recent_trend: float = 0
    days_since_practice: int = 0
    notes_read_pct: float = 0


class WeakTopicRequest(BaseModel):
    topics: List[TopicStats]


@app.get("/")
def health():
    return {"status": "ok", "service": "PrepGenius ML"}


@app.post("/predict/weak-topics")
def predict_weak_topics(req: WeakTopicRequest):
    if not req.topics:
        return {"results": []}

    df = pd.DataFrame([t.model_dump() for t in req.topics])
    X = df[FEATURES]
    probs = weak_model.predict_proba(X)
    classes = list(weak_model.classes_)
    levels = weak_model.predict(X)

    results = []
    for i, t in enumerate(req.topics):
        p = dict(zip(classes, probs[i]))
        results.append(
            {
                "topic": t.topic,
                "level": str(levels[i]),
                "weak_probability": round(float(p.get("Weak", 0)), 3),
                "confidence": round(float(max(probs[i])), 3),
            }
        )

    results.sort(key=lambda r: r["weak_probability"], reverse=True)
    return {"results": results}
_readiness_model = joblib.load(Path(__file__).parent / "models" / "placement_readiness.joblib")

class ReadinessRequest(BaseModel):
    progress_pct: float
    quiz_accuracy: float
    mocks_taken: int
    mock_score: float
    streak_days: int
    notes_read_pct: float
    weak_topic_ratio: float

@app.post("/predict/readiness")
def predict_readiness(req: ReadinessRequest):
    row = pd.DataFrame([req.dict()])
    score = float(_readiness_model.predict(row)[0])
    score = max(0.0, min(100.0, score))

    if score < 40:
        band = "Needs work"
    elif score < 70:
        band = "On track"
    else:
        band = "Placement ready"

    return {"readiness": round(score, 1), "band": band}
# ---------- Content recommender (TF-IDF + cosine similarity) ----------
import re
from typing import List
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

class Doc(BaseModel):
    id: str
    type: str
    title: str
    text: str = ""

class RecommendRequest(BaseModel):
    query: str
    documents: List[Doc]
    top_k: int = 3

def _sentences(text: str):
    parts = re.split(r"(?<=[.!?])\s+|\n+", text)
    cleaned = [p.strip(" #*-•>`") for p in parts]
    return [p for p in cleaned if len(p) > 25]

@app.post("/recommend")
def recommend(req: RecommendRequest):
    if not req.documents:
        return {"results": []}

    # title counted twice so it weighs more than body text
    corpus = [f"{d.title} {d.title} {d.text}" for d in req.documents]
    vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
    try:
        matrix = vec.fit_transform(corpus + [req.query])
    except ValueError:
        return {"results": []}

    sims = cosine_similarity(matrix[-1], matrix[:-1]).flatten()
    order = sims.argsort()[::-1][: req.top_k]

    results = []
    for idx in order:
        if sims[idx] <= 0:
            continue
        d = req.documents[idx]

        # pick the 2 most relevant sentences inside this document
        snippets = []
        sents = _sentences(d.text)
        if sents:
            try:
                sv = TfidfVectorizer(stop_words="english").fit(sents + [req.query])
                ss = cosine_similarity(sv.transform([req.query]), sv.transform(sents)).flatten()
                for j in ss.argsort()[::-1][:2]:
                    if ss[j] > 0:
                        snippets.append(sents[j])
            except ValueError:
                pass

        results.append({
            "id": d.id,
            "type": d.type,
            "title": d.title,
            "score": round(float(sims[idx]), 3),
            "snippets": snippets,
        })
    return {"results": results}

# ---------- Student segmentation (K-Means) + model info ----------
import json
import segmentation


class StudentRow(BaseModel):
    id: str = ""
    progress_pct: float = 0
    quiz_accuracy: float = 0
    mocks_taken: int = 0
    mock_score: float = 0
    streak_days: int = 0
    notes_read_pct: float = 0
    weak_topic_ratio: float = 0.5


class SegmentRequest(BaseModel):
    students: List[StudentRow]


@app.post("/predict/segment")
def predict_segment(req: SegmentRequest):
    rows = [s.model_dump() for s in req.students]
    segs = segmentation.segment(rows)
    results = []
    for row, seg in zip(rows, segs):
        score = float(_readiness_model.predict(pd.DataFrame([{k: row[k] for k in segmentation.FEATURES}]))[0])
        results.append(
            {
                "id": row["id"],
                "segment": seg["segment"],
                "confidence": seg["confidence"],
                "readiness": round(max(0.0, min(100.0, score)), 1),
            }
        )
    return {"results": results}


@app.get("/model-info")
def model_info():
    base = Path(__file__).parent / "models"

    def load(name):
        p = base / name
        return json.loads(p.read_text()) if p.exists() else None

    return {
        "weak_topic": load("weak_topic_metrics.json"),
        "readiness": load("placement_readiness_metrics.json"),
        "segmentation": segmentation.info(),
    }


# ---------- Resume <-> Job description matching ----------
import resume_skills


class ResumeMatchRequest(BaseModel):
    resume: str
    job: str


@app.post("/resume/match")
def resume_match(req: ResumeMatchRequest):
    return resume_skills.match(req.resume, req.job)
