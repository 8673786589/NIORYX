"""Whole-file PaySim summary.

Reads all ~6.36M PaySim rows once (in chunks, to keep memory low), adds them
up, and saves the totals to a small JSON cache. Later calls read the cache.
The cache is rebuilt automatically if the source CSV changes (size or mtime).
"""

import json
import threading
from pathlib import Path

import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SOURCE = PROJECT_ROOT / "data" / "raw" / "paysim" / "PS_20174392719_1491204439457_log.csv"
CACHE = PROJECT_ROOT / "data" / "processed" / "paysim" / "summary.json"
CACHE_VERSION = 1

# Amount bands (upper bounds, in PaySim's currency-less units).
BANDS = [
    ("< 1K", 1_000),
    ("1K–10K", 10_000),
    ("10K–100K", 100_000),
    ("100K–1M", 1_000_000),
    ("1M–10M", 10_000_000),
    ("10M+", float("inf")),
]

_lock = threading.Lock()


def _fingerprint():
    stat = SOURCE.stat()
    return {"size": stat.st_size, "mtime": int(stat.st_mtime), "version": CACHE_VERSION}


def _row_dicts(frame):
    out = []
    for r in frame.itertuples(index=False):
        out.append({
            "step": int(r.step),
            "type": r.type,
            "amount": round(float(r.amount), 2),
            "nameOrig": r.nameOrig,
            "oldbalanceOrg": round(float(r.oldbalanceOrg), 2),
            "newbalanceOrig": round(float(r.newbalanceOrig), 2),
            "nameDest": r.nameDest,
            "oldbalanceDest": round(float(r.oldbalanceDest), 2),
            "newbalanceDest": round(float(r.newbalanceDest), 2),
            "isFraud": int(r.isFraud),
            "isFlaggedFraud": int(r.isFlaggedFraud),
        })
    return out


def _compute():
    dtypes = {
        "step": "int32", "type": "category", "amount": "float64",
        "nameOrig": "string", "oldbalanceOrg": "float64", "newbalanceOrig": "float64",
        "nameDest": "string", "oldbalanceDest": "float64", "newbalanceDest": "float64",
        "isFraud": "int8", "isFlaggedFraud": "int8",
    }
    edges = [0] + [b for _, b in BANDS]

    rows = fraud = flagged = 0
    amount = fraud_amount = 0.0
    emptied = emptied_fraud = 0
    by_type = {}
    by_step = {}
    bands = np.zeros((len(BANDS), 2), dtype=np.int64)
    fraud_parts = []
    tail = None

    for chunk in pd.read_csv(SOURCE, dtype=dtypes, chunksize=1_000_000):
        is_fraud = chunk["isFraud"] == 1
        rows += len(chunk)
        fraud += int(is_fraud.sum())
        flagged += int(chunk["isFlaggedFraud"].sum())
        amount += float(chunk["amount"].sum())
        fraud_amount += float(chunk.loc[is_fraud, "amount"].sum())

        drained = (
            (chunk["oldbalanceOrg"] > 0)
            & (chunk["newbalanceOrig"] == 0)
            & ((chunk["amount"] - chunk["oldbalanceOrg"]).abs() < 0.01)
        )
        emptied += int(drained.sum())
        emptied_fraud += int((drained & is_fraud).sum())

        g = chunk.groupby("type", observed=True).agg(
            count=("amount", "size"), amount=("amount", "sum"), fraud=("isFraud", "sum")
        )
        fa = chunk[is_fraud].groupby("type", observed=True)["amount"].sum()
        for t, r in g.iterrows():
            cur = by_type.setdefault(str(t), {"count": 0, "amount": 0.0, "fraud": 0, "fraud_amount": 0.0})
            cur["count"] += int(r["count"])
            cur["amount"] += float(r["amount"])
            cur["fraud"] += int(r["fraud"])
            cur["fraud_amount"] += float(fa.get(t, 0.0))

        s = chunk.groupby("step").agg(
            count=("amount", "size"), amount=("amount", "sum"), fraud=("isFraud", "sum")
        )
        for step, r in s.iterrows():
            cur = by_step.setdefault(int(step), [0, 0.0, 0])
            cur[0] += int(r["count"])
            cur[1] += float(r["amount"])
            cur[2] += int(r["fraud"])

        idx = np.digitize(chunk["amount"].to_numpy(), edges[1:-1], right=False)
        bands[:, 0] += np.bincount(idx, minlength=len(BANDS))
        bands[:, 1] += np.bincount(idx, weights=is_fraud.to_numpy(), minlength=len(BANDS)).astype(np.int64)

        fraud_parts.append(chunk[is_fraud])
        tail = chunk.tail(200)

    fraud_rows = pd.concat(fraud_parts) if fraud_parts else pd.DataFrame()
    hours = [[0, 0] for _ in range(24)]
    for step, (c, _a, f) in by_step.items():
        hours[step % 24][0] += c
        hours[step % 24][1] += f

    return {
        "dataset_id": "paysim",
        "name": "PaySim",
        "rows": rows,
        "fraud": fraud,
        "flagged": flagged,
        "amount": round(amount, 2),
        "fraud_amount": round(fraud_amount, 2),
        "emptied_accounts": emptied,
        "emptied_accounts_fraud": emptied_fraud,
        "steps": max(by_step) if by_step else 0,
        "by_type": [
            {"type": t, **{k: (round(v, 2) if isinstance(v, float) else v) for k, v in d.items()}}
            for t, d in sorted(by_type.items(), key=lambda kv: -kv[1]["count"])
        ],
        "by_step": [
            {"step": s, "count": c, "amount": round(a, 2), "fraud": f}
            for s, (c, a, f) in sorted(by_step.items())
        ],
        "by_hour": [{"hour": h, "count": c, "fraud": f} for h, (c, f) in enumerate(hours)],
        "amount_bands": [
            {"band": label, "count": int(bands[i, 0]), "fraud": int(bands[i, 1])}
            for i, (label, _) in enumerate(BANDS)
        ],
        # Largest fraud cases (for the network graph and alert lists).
        "top_fraud": _row_dicts(fraud_rows.nlargest(400, "amount")) if len(fraud_rows) else [],
        # Last rows in the file = the latest simulated activity.
        "latest": _row_dicts(tail.iloc[::-1]) if tail is not None else [],
    }


BUNDLED = PROJECT_ROOT / "data" / "bundled" / "paysim_summary.json"


def get_summary():
    if not SOURCE.exists():
        # Hosted without the 470 MB CSV: use the committed copy, which was
        # computed from the full file (scripts/build_bundled_data.py).
        try:
            return json.loads(BUNDLED.read_text(encoding="utf-8"))["summary"]
        except (OSError, ValueError, KeyError):
            return None
    fp = _fingerprint()
    with _lock:
        if CACHE.exists():
            try:
                cached = json.loads(CACHE.read_text(encoding="utf-8"))
                if cached.get("fingerprint") == fp:
                    return cached["summary"]
            except (ValueError, KeyError):
                pass
        summary = _compute()
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        CACHE.write_text(json.dumps({"fingerprint": fp, "summary": summary}), encoding="utf-8")
        return summary
