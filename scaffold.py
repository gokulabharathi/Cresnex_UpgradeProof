import os

# Define the structure
structure = {
    "backend": {
        "requirements.txt": "fastapi\nuvicorn\nsqlalchemy\npsycopg2-binary\nweb3\npyjwt\npydantic\n",
        "main.py": "from fastapi import FastAPI\n\napp = FastAPI(title='Cresnex UpgradeProof API')\n\n@app.get('/')\ndef read_root():\n    return {'Hello': 'World'}\n",
        "database": {
            "__init__.py": "",
            "models.py": "from sqlalchemy import Column, Integer, String\n# ... add models here\n"
        },
        "services": {
            "__init__.py": "",
            "analyzer.py": "def analyze_storage_layout(contract_source):\n    pass\n",
            "ipfs.py": "def upload_to_ipfs(manifest):\n    pass\n"
        },
        "routers": {
            "__init__.py": "",
            "auth.py": "from fastapi import APIRouter\nrouter = APIRouter()\n",
            "contracts.py": "from fastapi import APIRouter\nrouter = APIRouter()\n"
        }
    },
    "contracts": {
        "foundry.toml": "[profile.default]\nsrc = 'src'\nout = 'out'\nlibs = ['lib']\n",
        "src": {
            "UpgradeGate.sol": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.20;\n\ncontract UpgradeGate {\n}\n",
            "TimelockManager.sol": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.20;\n\ncontract TimelockManager {\n}\n"
        },
        "test": {
            "UpgradeGate.t.sol": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.20;\nimport 'forge-std/Test.sol';\n\ncontract UpgradeGateTest is Test {\n}\n"
        }
    },
    "frontend": {
        "package.json": '{\n  "name": "cresnex-frontend",\n  "version": "0.1.0",\n  "private": true,\n  "scripts": {\n    "dev": "next dev",\n    "build": "next build",\n    "start": "next start",\n    "lint": "next lint"\n  },\n  "dependencies": {\n    "next": "14.2.0",\n    "react": "^18",\n    "react-dom": "^18",\n    "ethers": "^6.0.0"\n  },\n  "devDependencies": {\n    "typescript": "^5",\n    "@types/node": "^20",\n    "@types/react": "^18",\n    "@types/react-dom": "^18",\n    "postcss": "^8",\n    "tailwindcss": "^3.4.1",\n    "eslint": "^8",\n    "eslint-config-next": "14.2.0"\n  }\n}',
        "tsconfig.json": '{\n  "compilerOptions": {\n    "target": "es5",\n    "lib": ["dom", "dom.iterable", "esnext"],\n    "allowJs": true,\n    "skipLibCheck": true,\n    "strict": true,\n    "noEmit": true,\n    "esModuleInterop": true,\n    "module": "esnext",\n    "moduleResolution": "bundler",\n    "resolveJsonModule": true,\n    "isolatedModules": true,\n    "jsx": "preserve",\n    "incremental": true,\n    "plugins": [\n      {\n        "name": "next"\n      }\n    ],\n    "paths": {\n      "@/*": ["./src/*"]\n    }\n  },\n  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],\n  "exclude": ["node_modules"]\n}',
        "src": {
            "app": {
                "layout.tsx": "export default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang=\"en\">\n      <body>{children}</body>\n    </html>\n  )\n}",
                "page.tsx": "export default function Home() {\n  return (\n    <main className=\"flex min-h-screen flex-col items-center justify-between p-24\">\n      <h1>Welcome to Cresnex UpgradeProof</h1>\n    </main>\n  )\n}",
                "globals.css": "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n"
            }
        }
    },
    "docs": {
        "architecture.md": "# System Architecture\n",
        "database_schema.md": "# Database Schema\n",
        "sequence_diagram.md": "# Sequence Diagram\n",
        "conference_paper_methodology.md": "# Conference Paper Methodology\n"
    },
    "docker-compose.yml": "version: '3.8'\nservices:\n  db:\n    image: postgres:15\n    environment:\n      POSTGRES_USER: user\n      POSTGRES_PASSWORD: password\n      POSTGRES_DB: cresnex\n",
}

def create_structure(base_path, struct):
    for name, content in struct.items():
        path = os.path.join(base_path, name)
        if isinstance(content, dict):
            os.makedirs(path, exist_ok=True)
            create_structure(path, content)
        else:
            with open(path, "w") as f:
                f.write(content)

if __name__ == "__main__":
    create_structure(".", structure)
    print("Scaffolding complete.")
