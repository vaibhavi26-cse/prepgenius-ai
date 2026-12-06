"""Student segmentation with K-Means (unsupervised learning).

The clusters are learned from the same behavioural features the readiness model uses.
After fitting, clusters are ranked by their average readiness, so the names are meaningful:
highest = "Strong", middle = "Average", lowest = "Needs help".
"""
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

FEATURES = [
    "progress_pct",
    "quiz_accuracy",
    "mocks_taken",
    "mock_score",
    "streak_days",
    "notes_read_pct",
    "weak_topic_ratio",
]
NAMES = ["Needs help", "Average", "Strong"]  # lowest -> highest readiness
K = 3

_df = pd.read_csv(Path(__file__).parent / "data" / "placement_readiness.csv")
_scaler = StandardScaler().fit(_df[FEATURES])
_X = _scaler.transform(_df[FEATURES])
_km = KMeans(n_clusters=K, n_init=10, random_state=42).fit(_X)

# rank clusters by mean readiness so names are meaningful
_df["_c"] = _km.labels_
_order = _df.groupby("_c")["readiness"].mean().sort_values().index.tolist()
_rank = {cluster: i for i, cluster in enumerate(_order)}  # cluster id -> 0 (lowest) .. 2 (highest)

_sample = np.random.RandomState(0).choice(len(_X), size=min(2000, len(_X)), replace=False)
SILHOUETTE = float(silhouette_score(_X[_sample], _km.labels_[_sample]))


def segment(rows):
    """rows: list of dicts holding the 7 features. Returns one result per row."""
    if not rows:
        return []
    X = _scaler.transform(pd.DataFrame(rows)[FEATURES])
    dist = _km.transform(X)  # distance to every centroid
    out = []
    for d in dist:
        order = np.argsort(d)
        nearest, second = d[order[0]], d[order[1]]
        confidence = 1 - nearest / (nearest + second) if (nearest + second) > 0 else 0.5
        out.append(
            {
                "segment": NAMES[_rank[int(order[0])]],
                "confidence": round(float(confidence), 3),
            }
        )
    return out


def info():
    sizes = _df.groupby("_c").size()
    centroids = _scaler.inverse_transform(_km.cluster_centers_)
    clusters = []
    for cluster in _order:
        clusters.append(
            {
                "name": NAMES[_rank[cluster]],
                "share_pct": round(100 * float(sizes[cluster]) / len(_df), 1),
                "avg_readiness": round(float(_df[_df["_c"] == cluster]["readiness"].mean()), 1),
                "centroid": {f: round(float(v), 1) for f, v in zip(FEATURES, centroids[cluster])},
            }
        )
    return {
        "algorithm": "K-Means",
        "k": K,
        "samples": int(len(_df)),
        "silhouette": round(SILHOUETTE, 3),
        "clusters": clusters,
    }
