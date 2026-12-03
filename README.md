# NIORYX – Real-Time Financial Fraud Detection Platform

**Explainable fraud intelligence: see the pattern, and the reason behind every alert.**

🔗 **Live demo: [https://nioryx.onrender.com/](https://nioryx.onrender.com/)**

> ⏳ The demo runs on Render's free tier. If nobody has visited for a while, the
> server is asleep and the **first load can take about 30–60 seconds**. After
> that it is fast.

---

## What it does

NIORYX scores financial transactions for fraud risk and explains **why**
each one was flagged, then turns millions of transactions into dashboards,
network graphs and investigation tools that a fraud analyst can act on.

It works with two kinds of data:

- **Live transactions** stored in PostgreSQL, each scored by a rule-based
  engine (0–100 risk score, risk level and human-readable reasons). The feed
  refreshes every 30 seconds.
- **Public research datasets** (PaySim, BankSim, Credit Card Fraud), which any
  module can switch to with one click.

### Patterns found in the data

Built from all **6,362,620 PaySim transactions**:

- **8,008 transfers drained the sender's entire balance to zero, and every one
  of them was fraud** (97.5% of all 8,213 fraud cases). The dataset's own rule
  flagged only 16.
- The fraud rate peaks at **22% at 05:00**, while honest traffic is asleep.
- Fraud appears **only** in `TRANSFER` and `CASH_OUT` payments.

---

## Features

**Dashboards and analysis**
- Overview built from the full 6.36M-row PaySim file: key figures, an hourly
  "transaction pulse" over 31 simulated days, and fraud by payment type, amount
  band and hour of day
- Global data-source switch (Live / PaySim / BankSim / Credit Card) used by
  every module
- Transactions explorer with search, risk filter, sorting, paging and CSV export
- Risk monitoring, fraud intelligence, global activity and score-distribution
  views, all computed from real data
- **Entity network graph** (d3-force on canvas) that finds connected account
  clusters and highlights suspicious ones
- **Dataset Intelligence**: browse datasets, upload your own CSV (signed in)
  and explore it as a **3D scatter plot** (three.js)
- Transaction drawer with risk reasons, on-demand re-screening and an audit trail

**Case work (signed in)**
- Investigations, an evidence centre (secure file upload and download),
  notifications and server-side report export

**Accounts and security**
- Register with **email verification**, login, logout, forgot / reset /
  change password
- **Sign in with Google** (OAuth ID-token verification)
- JWT sessions that can be revoked, **Argon2** password hashing and login
  brute-force protection
- Public, read-only dashboards; uploads and cases stay private to their owner

**Experience**
- Cinematic full-screen intro with an original, code-generated soundtrack
  (Web Audio API)
- **Ctrl+K command palette** and keyboard shortcuts (press `?`)
- Accessible: WCAG AA contrast, full keyboard use, visible focus, and the
  OS "reduce motion" setting is respected
- Responsive from phone to desktop; heavy pages (graph, 3D) load only when opened

---

## Tech stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, d3, three.js |
| Backend | Python, FastAPI, SQLAlchemy, Alembic, pandas |
| Database | PostgreSQL (Neon in production, SQLite for quick local runs) |
| Auth and email | JWT, Argon2 (pwdlib), Google OAuth, Resend |
| Testing | pytest (175 backend tests), ESLint, TypeScript strict mode |
| Hosting | Render (one service: FastAPI serves the built React app) |

---

## Screenshots

> Add your screenshots to `docs/screenshots/` and they will appear here.

| Intro | Overview |
|---|---|
| ![Intro](docs/screenshots/intro.png) | ![Overview](docs/screenshots/overview.png) |

| Entity network | Dataset Intelligence |
|---|---|
| ![Entity network](docs/screenshots/network.png) | ![Dataset Intelligence](docs/screenshots/datasets.png) |

---

## Run it locally

You need **Python 3.11+** and **Node.js 20.19+ (or 22+)**.

### 1. Backend (FastAPI, port 8000)

```bash
git clone https://github.com/8673786589/NIORYX.git
cd NIORYX

python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

Create your settings file from the example:

```bash
# Windows:
copy .env.example .env
# macOS / Linux:
cp .env.example .env
```

Open `.env` and set at least:

- `JWT_SECRET_KEY`: any long random string (32+ characters)
- `DATABASE_URL`: your PostgreSQL URL, **or delete the line** to use a local
  SQLite file (no database install needed)

In development (`ENVIRONMENT=development`), email links are printed to the
backend terminal if Resend is not configured, so you can still verify accounts.

Start the server:

```bash
uvicorn main:app --reload --port 8000
```

Tables are created automatically on first start.

### 2. Frontend (React, port 5173)

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. The dev server forwards `/api` and `/auth`
requests to the backend on port 8000.

Google sign-in is optional. To enable it, copy `frontend/.env.example` to
`frontend/.env`, set `VITE_GOOGLE_CLIENT_ID`, and set the same value as
`GOOGLE_CLIENT_ID` in the backend `.env`.

### 3. Datasets

The repo includes small samples in `data/bundled/` (1,000 rows of each dataset
plus the full-file PaySim summary), so everything works straight after cloning.

For the full datasets, download them from Kaggle and place them here:

| Dataset | Kaggle | Path |
|---|---|---|
| PaySim | `ealaxi/paysim1` | `data/raw/paysim/PS_20174392719_1491204439457_log.csv` |
| BankSim | `ealaxi/banksim1` | `data/raw/banksim/bs140513_032310.csv` (and `bsNET140513_032310.csv`) |
| Credit Card Fraud | `mlg-ulb/creditcardfraud` | `data/raw/credit_card/creditcard.csv` |

The backend uses the full files automatically when they are present.

### 4. Tests and checks

```bash
python -m pytest            # backend tests
cd frontend
npm run lint                # ESLint
npm run build               # type-check + production build
```

---

## Deployment

`render.yaml` describes the Render service. It installs the Python packages,
builds the React app and starts FastAPI, which serves both the API and the site.
Secrets are entered in the Render dashboard, never committed.

---

## Datasets and credit

- **PaySim**: E. A. Lopez-Rojas, A. Elmir, S. Axelsson (2016)
- **BankSim**: E. A. Lopez-Rojas, S. Axelsson (2014)
- **Credit Card Fraud Detection**: Machine Learning Group, ULB

See [`data/bundled/README.md`](data/bundled/README.md) for details.

---

## Author

**Vinay Konda Reddy Goluguri** · Avyrnex Labs, Project 001

[LinkedIn](https://www.linkedin.com/in/vinay-konda-reddy-goluguri-b9250131b)
