from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers.contracts import router as contracts_router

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
            "Storage Layout Comparison Engine",
            "ABI & Selector Compatibility Inspector",
            "Initializer & Reinitializer Guard Check",
            "Access Control Modifier Diff Inspector",
            "Bytecode & Metadata Hash Verifier",
            "Automated Foundry Test Automation Service",
            "Cryptographic Upgrade Safety Manifest Generator",
            "Multi-Party Approval & Timelock Governance Controller"
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
