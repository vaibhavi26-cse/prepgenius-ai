import json
import joblib
import pandas as pd
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score

df = pd.read_csv("data/placement_readiness.csv")
X = df.drop(columns=["readiness"])
y = df["readiness"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

candidates = {
    "Linear Regression": LinearRegression(),
    "Random Forest": RandomForestRegressor(n_estimators=200, random_state=42),
    "Gradient Boosting": GradientBoostingRegressor(random_state=42),
}

best_name, best_model, best_r2 = None, None, -1
results = {}

for name, model in candidates.items():
    model.fit(X_train, y_train)
    pred = model.predict(X_test)
    mae = mean_absolute_error(y_test, pred)
    r2 = r2_score(y_test, pred)
    results[name] = {"MAE": round(mae, 2), "R2": round(r2, 4)}
    print(f"{name:20s}  MAE = {mae:.2f}   R2 = {r2:.4f}")
    if r2 > best_r2:
        best_name, best_model, best_r2 = name, model, r2

print("\nBest model:", best_name)

Path("models").mkdir(exist_ok=True)
joblib.dump(best_model, "models/placement_readiness.joblib")
with open("models/placement_readiness_metrics.json", "w") as f:
    json.dump({"best": best_name, "results": results}, f, indent=2)
print("Saved models/placement_readiness.joblib")