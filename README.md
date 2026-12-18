# Churn Guard: Customer Churn Dashboard
React (dashboard) + FastAPI (Python) + SQLite (database) + Logistic Regression (ML)

## Chalane ka tareeqa (Node ki zaroorat nahi)
    cd backend
    python -m pip install -r requirements.txt
    python -m uvicorn main:app --reload

Browser mein http://localhost:8000 kholein.
Pehli dafa 150 demo customers database (backend/churn.db) mein ban jate hain.

## Frontend badalna ho (Node chahiye)
    cd frontend
    npm install
    npm run dev          # http://localhost:5173 (backend bhi chalta rahe)
    npm run build        # dist folder dobara banta hai

## Asli data
backend/train.csv banayein: tenure_months, monthly_charges, support_calls, late_payments, yearly_contract, churn (0/1).
Phir backend/churn.db delete karke backend dobara chalayein.
