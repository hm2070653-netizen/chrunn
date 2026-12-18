import random
import sqlite3
from contextlib import contextmanager
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from model import COEF, FEATURES, METRICS, model, synthetic

DB = Path(__file__).parent / "churn.db"
DIST = Path(__file__).parent.parent / "frontend" / "dist"

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])

@contextmanager
def db():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    try:
        yield con
        con.commit()
    finally:
        con.close()

def level(r): return "High" if r >= 60 else "Medium" if r >= 30 else "Low"
def plan(c): return "Basic" if c < 45 else "Standard" if c < 80 else "Premium"

def insert(df):
    df = df.copy()
    df["risk"] = (model.predict_proba(df[FEATURES])[:, 1] * 100).round().astype(int)
    rows = [(str(r.customer), plan(r.monthly_charges), int(r.tenure_months), float(r.monthly_charges),
             int(r.support_calls), int(r.late_payments), int(r.yearly_contract), int(r.risk), level(int(r.risk)))
            for r in df.itertuples()]
    with db() as c:
        c.executemany("insert into customers(name, plan, tenure_months, monthly_charges, support_calls,"
                      " late_payments, yearly_contract, risk, level) values (?,?,?,?,?,?,?,?,?)", rows)

def init():
    with db() as c:
        c.execute("""create table if not exists customers(
            id integer primary key autoincrement, name text, plan text, tenure_months int, monthly_charges real,
            support_calls int, late_payments int, yearly_contract int, risk int, level text)""")
        empty = c.execute("select count(*) from customers").fetchone()[0] == 0
    if empty:  # demo customers so the dashboard is not blank
        rnd = random.Random(1)
        first = ["Ali", "Sara", "Hamza", "Ayesha", "Bilal", "Fatima", "Usman", "Zainab", "Ahmed", "Hina"]
        last = ["Khan", "Malik", "Sheikh", "Butt", "Raza", "Qureshi", "Abbasi"]
        df = synthetic(150).drop(columns="churn")
        df.insert(0, "customer", [f"{rnd.choice(first)} {rnd.choice(last)}" for _ in range(len(df))])
        insert(df)
init()

class Customer(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    tenure_months: int = Field(ge=0, le=120)
    monthly_charges: float = Field(ge=0, le=1000)
    support_calls: int = Field(ge=0, le=50)
    late_payments: int = Field(ge=0, le=50)
    yearly_contract: int = Field(ge=0, le=1)

@app.get("/api/summary")
def summary():
    with db() as c:
        row = c.execute("select count(*) total, coalesce(round(avg(risk)),0) avg_risk, coalesce(sum(case when"
                        " level='High' then monthly_charges end),0) revenue_at_risk from customers").fetchone()
        by_risk = {r["level"]: r["n"] for r in c.execute("select level, count(*) n from customers group by level")}
        by_plan = {r["plan"]: r["n"] for r in c.execute("select plan, count(*) n from customers group by plan")}
        contract = {("Yearly" if r["k"] else "Monthly"): r["v"] for r in c.execute(
            "select yearly_contract k, round(avg(risk)) v from customers group by yearly_contract")}
    return {**dict(row), "by_risk": by_risk, "by_plan": by_plan, "avg_risk_by_contract": contract,
            "metrics": METRICS, "factors": COEF}

@app.get("/api/customers")
def customers(risk: str = "", search: str = ""):
    sql, args = "select * from customers where name like ?", [f"%{search}%"]
    if risk in ("High", "Medium", "Low"):
        sql += " and level = ?"
        args.append(risk)
    with db() as c:
        return [dict(r) for r in c.execute(sql + " order by risk desc limit 300", args)]

@app.post("/api/customers")
def add(c: Customer):
    insert(pd.DataFrame([{"customer": c.name, **c.model_dump(exclude={"name"})}]))
    return {"ok": True}

@app.delete("/api/customers/{cid}")
def remove(cid: int):
    with db() as c:
        c.execute("delete from customers where id = ?", (cid,))
    return {"ok": True}

@app.post("/api/upload")
def upload(file: UploadFile = File(...)):
    try:
        df = pd.read_csv(file.file)
        df[FEATURES] = df[FEATURES].apply(pd.to_numeric)
        assert 0 < len(df) <= 5000 and "customer" in df
        assert not df[FEATURES].isna().any().any() and (df[FEATURES] >= 0).all().all()
        assert df.yearly_contract.isin([0, 1]).all()
    except Exception:
        raise HTTPException(400, "CSV needs: customer, " + ", ".join(FEATURES) + " (yearly_contract is 0 or 1).")
    insert(df)
    return {"added": len(df)}

if DIST.exists():  # serve the built React app, so Node is not needed to run
    app.mount("/", StaticFiles(directory=DIST, html=True))
