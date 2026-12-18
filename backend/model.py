import os
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = ["tenure_months", "monthly_charges", "support_calls", "late_payments", "yearly_contract"]

def synthetic(n=2000):
    """Fake starter data. Put real records in train.csv (FEATURES + churn) to replace it."""
    rng = np.random.default_rng(42)
    df = pd.DataFrame({
        "tenure_months": rng.integers(1, 72, n),
        "monthly_charges": rng.normal(65, 25, n).clip(20, 120).round(),
        "support_calls": rng.poisson(2, n),
        "late_payments": rng.poisson(1, n),
        "yearly_contract": rng.integers(0, 2, n)})
    z = (-0.04 * df.tenure_months + 0.02 * df.monthly_charges + 0.35 * df.support_calls
         + 0.4 * df.late_payments - 1.2 * df.yearly_contract + rng.normal(0, 1, n) - 0.3)
    df["churn"] = (z > 0).astype(int)
    return df

SYNTHETIC = not os.path.exists("train.csv")
data = synthetic() if SYNTHETIC else pd.read_csv("train.csv")
Xtr, Xte, ytr, yte = train_test_split(data[FEATURES], data.churn, test_size=.2, random_state=42, stratify=data.churn)
model = make_pipeline(StandardScaler(), LogisticRegression(class_weight="balanced")).fit(Xtr, ytr)
pred = model.predict(Xte)
METRICS = {"accuracy": round(accuracy_score(yte, pred) * 100), "recall": round(recall_score(yte, pred) * 100),
           "auc": round(roc_auc_score(yte, model.predict_proba(Xte)[:, 1]), 2), "synthetic": SYNTHETIC}
# which features push churn up (+) or down (-)
COEF = {k: round(float(v), 2) for k, v in zip(FEATURES, model[-1].coef_[0])}
