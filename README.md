# Cresnex UpgradeProof

**Cresnex UpgradeProof** is a security dashboard and governance workflow for reviewing EVM proxy contract upgrades before they are executed. It compares an implementation V1 with V2, reports upgrade risks, generates a signed safety manifest, and models multi-signature approval with a timelock.

> This repository is currently a demonstration/prototype. Do not use its simulated verification results or governance flow to authorize a production smart-contract upgrade without an independent audit.

## What it checks

- Storage-slot collisions, removed variables, and storage-gap changes
- ABI and function-selector compatibility
- Initializer and reinitializer protection
- Access-control and modifier changes
- Bytecode/compiler metadata differences
- Foundry security tests and invariant checks
- Hashable upgrade-safety manifests
- Multi-signature approval and timelock scheduling

## Project structure

```text
frontend/     Next.js 14 dashboard
backend/      FastAPI verification API
contracts/    Solidity contracts and Foundry tests
docs/         Architecture, schema, and methodology notes
main.py       Root entry point for the FastAPI service
```

## Run locally

### Backend

Requirements: Python 3.10+ (Python 3.12 is recommended), and optionally [Foundry](https://book.getfoundry.sh/getting-started/installation) for real contract tests.

```bash
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API documentation is available at <http://localhost:8000/docs>.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>.

The frontend uses `http://localhost:8000` by default. For another API location, create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=https://your-api.example.com
```

## API endpoints

The FastAPI service currently exposes:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/` | Service status and module list |
| `POST` | `/api/contracts/verify-upgrade` | Analyze a V1/V2 upgrade and create a manifest |
| `GET` | `/api/contracts/proposals` | List proposals held by the running service |
| `GET` | `/api/contracts/proposals/{proposal_id}` | Read one proposal |
| `POST` | `/api/contracts/governance/sign` | Add a proposal signature |
| `POST` | `/api/contracts/governance/schedule` | Schedule an approved proposal |

Interactive OpenAPI documentation is served at `/docs`.

## Solidity tests

From the repository root:

```bash
cd contracts
forge test
```

The API invokes `forge test --json` when Foundry is installed. If Foundry is unavailable, the current prototype returns a simulated test result for the dashboard.

## Free deployment

### Backend on Render

Create a free Python Web Service for this repository with:

```text
Root Directory:   (empty)
Build Command:    pip install -r backend/requirements.txt
Start Command:    uvicorn main:app --app-dir backend --host 0.0.0.0 --port $PORT
Health Check:     /
```

### Frontend on Vercel

Import the repository as a Next.js project and set **Root Directory** to `frontend`. Add:

```env
NEXT_PUBLIC_API_URL=https://your-render-service.onrender.com
```

Free Render services sleep after inactivity, so the first request after a pause may take a minute.

## Important prototype notes

- Proposals, verification manifests, and signatures persist in SQLite (`cresnex.db`) locally or PostgreSQL when `DATABASE_URL` is configured.
- IPFS pinning supports `PINATA_JWT` or a local IPFS node (`IPFS_API_URL`), with deterministic CIDv0 fallback when unconfigured.
- Foundry (`forge test`) and Slither (`slither`) execute live when installed in `PATH`; otherwise the Python CTVD graph analyzer and behavioural suite run automatically.
- Configure `CORS` allowed origins for your deployed frontend domain before production use.

## License

No license has been declared yet. Add a license file before distributing or reusing this project.
