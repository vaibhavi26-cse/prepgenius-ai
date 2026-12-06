import numpy as np
import pandas as pd

rng = np.random.default_rng(42)
N = 6000  # number of student-topic records

# True hidden "skill" of the student on that topic (0 to 1)
skill = rng.beta(2, 2, N)

attempts = rng.integers(1, 15, N)
accuracy = np.clip(skill + rng.normal(0, 0.08, N), 0, 1)          # % correct
avg_time = np.clip(70 - 45 * skill + rng.normal(0, 8, N), 10, 120)  # sec per question
recent_trend = np.clip((skill - 0.5) * 0.4 + rng.normal(0, 0.1, N), -0.5, 0.5)
days_since = rng.integers(0, 60, N)                                 # days since last practice
notes_read_pct = np.clip(skill * 0.6 + rng.normal(0.2, 0.15, N), 0, 1)

# Label comes from the hidden skill plus some noise, so it's not perfectly predictable
score = skill + rng.normal(0, 0.05, N)
label = np.where(score < 0.40, "Weak", np.where(score < 0.70, "Average", "Strong"))

df = pd.DataFrame({
    "attempts": attempts,
    "accuracy": accuracy.round(3),
    "avg_time_sec": avg_time.round(1),
    "recent_trend": recent_trend.round(3),
    "days_since_practice": days_since,
    "notes_read_pct": notes_read_pct.round(3),
    "label": label,
})

df.to_csv("data/topic_performance.csv", index=False)
print(df.head())
print("\nLabel counts:\n", df["label"].value_counts())