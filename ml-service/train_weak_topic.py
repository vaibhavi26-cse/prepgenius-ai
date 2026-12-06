import json
import os

import joblib
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/topic_performance.csv")

FEATURES = [
    "attempts",
    "accuracy",
    "avg_time_sec",
    "recent_trend",
    "days_since_practice",
    "notes_read_pct",
]
X = df[FEATURES]
y = df["label"]

# 80% to learn from, 20% kept hidden to test honestly
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

candidates = {
    "Logistic Regression": make_pipeline(
        StandardScaler(), LogisticRegression(max_iter=1000)
    ),
    "Random Forest": RandomForestClassifier(n_estimators=200, random_state=42),
    "Gradient Boosting": GradientBoostingClassifier(random_state=42),
}

results = {}
best_name, best_model, best_acc = None, None, 0

for name, model in candidates.items():
    cv = cross_val_score(model, X_train, y_train, cv=5).mean()
    model.fit(X_train, y_train)
    acc = accuracy_score(y_test, model.predict(X_test))
    results[name] = {"cv_accuracy": round(cv, 4), "test_accuracy": round(acc, 4)}
    print(f"{name:20s}  cross-val: {cv:.3f}   test: {acc:.3f}")
    if acc > best_acc:
        best_name, best_model, best_acc = name, model, acc

print(f"\nBest model: {best_name} ({best_acc:.3f})\n")

pred = best_model.predict(X_test)
labels = ["Weak", "Average", "Strong"]
print(classification_report(y_test, pred, labels=labels))
print("Confusion matrix (rows = real, columns = predicted):")
print(pd.DataFrame(confusion_matrix(y_test, pred, labels=labels),
                   index=labels, columns=labels))

# Which inputs mattered most
if hasattr(best_model, "feature_importances_"):
    imp = pd.Series(best_model.feature_importances_, index=FEATURES)
    print("\nFeature importance:")
    print(imp.sort_values(ascending=False).round(3))

# Save the model + info for the API
os.makedirs("models", exist_ok=True)
joblib.dump({"model": best_model, "features": FEATURES}, "models/weak_topic.joblib")
with open("models/weak_topic_metrics.json", "w") as f:
    json.dump({"best": best_name, "results": results}, f, indent=2)
print("\nSaved models/weak_topic.joblib")