import numpy as np
import pandas as pd
from pathlib import Path

rng = np.random.default_rng(42)
N = 6000

# a hidden "student ability" so the features are realistic and correlated
ability = rng.beta(2.5, 2.5, N)

progress_pct = np.clip(ability * 100 + rng.normal(0, 15, N), 0, 100)
quiz_accuracy = np.clip(ability * 100 + rng.normal(0, 12, N), 0, 100)
mocks_taken = np.clip(np.round(ability * 10 + rng.normal(0, 2.5, N)), 0, 15).astype(int)
mock_score = np.clip(ability * 100 + rng.normal(0, 14, N), 0, 100)
mock_score = np.where(mocks_taken == 0, 0, mock_score)
streak_days = np.clip(np.round(ability * 20 + rng.normal(0, 5, N)), 0, 30).astype(int)
notes_read_pct = np.clip(ability * 100 + rng.normal(0, 18, N), 0, 100)
weak_topic_ratio = np.clip((1 - ability) + rng.normal(0, 0.15, N), 0, 1)

# readiness rule (the "ground truth" the model must learn) + noise
readiness = (
    0.20 * progress_pct
    + 0.25 * quiz_accuracy
    + 0.20 * mock_score * np.minimum(mocks_taken, 5) / 5
    + 0.10 * np.minimum(streak_days, 14) / 14 * 100
    + 0.10 * notes_read_pct
    + 0.15 * (1 - weak_topic_ratio) * 100
)
readiness = np.clip(readiness + rng.normal(0, 3, N), 0, 100)

df = pd.DataFrame({
    "progress_pct": progress_pct.round(1),
    "quiz_accuracy": quiz_accuracy.round(1),
    "mocks_taken": mocks_taken,
    "mock_score": mock_score.round(1),
    "streak_days": streak_days,
    "notes_read_pct": notes_read_pct.round(1),
    "weak_topic_ratio": weak_topic_ratio.round(3),
    "readiness": readiness.round(1),
})

Path("data").mkdir(exist_ok=True)
df.to_csv("data/placement_readiness.csv", index=False)
print("Saved", len(df), "rows to data/placement_readiness.csv")
print(df.describe().round(1))