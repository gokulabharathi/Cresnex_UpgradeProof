from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database.session import init_db
from routers.contracts import router as contracts_router

init_db()

app = FastAPI(
    title="Cresnex UpgradeProof API Engine",
    description="Smart Contract Upgrade Safety Verification & Automated Governance Management API",
    version="1.0.0"
)

# Enable CORS for Next.js/Vite Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(contracts_router)

@app.get("/")
def read_root():
    return {
        "service": "Cresnex UpgradeProof",
        "status": "ONLINE",
        "modules": [
            "1. Smart Contract Input Module",
            "2. Proxy Relationship Validation Module",
            "3. Storage Layout and ABI Compatibility Module",
            "4. Initializer and Access-Control Validation Module",
            "5. Vulnerability Detection Module (CTVD + Slither)",
            "6. Behavioural Testing Module",
            "7. Safety Evidence Manifest and Governance Module",
            "8. Upgrade Decision and Execution Module (PASS / WARNING / BLOCK)"
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
