# ModeLLISA — Guarda-Roupa Inteligente & Estúdio de Estilo com IA

Monorepo oficial do projeto **ModeLLISA**, preparado para deploy contínuo via **GitHub (`vilsonjoner-code`)** e **Railway**.

## Arquitetura do Monorepo

```text
modellisa/
├── .gitignore
├── README.md
├── frontend/                  # React + TypeScript + Vite + Tailwind CSS + PWA
│   ├── index.html
│   ├── package.json
│   ├── public/
│   │   └── manifest.webmanifest
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── index.css
│       ├── types/index.ts
│       ├── data/mockCatalog.ts
│       ├── services/api.ts
│       ├── context/AppContext.tsx
│       ├── components/
│       │   ├── BrandLogo.tsx
│       │   ├── AppHeader.tsx
│       │   ├── BottomNav.tsx
│       │   ├── FlatLayCanvas.tsx
│       │   ├── QuickCaptureSheet.tsx
│       │   └── PlansModal.tsx
│       └── pages/
│           ├── OnboardingPage.tsx
│           ├── TodayPage.tsx
│           ├── WardrobePage.tsx
│           ├── StudioPage.tsx
│           ├── TripsPage.tsx
│           └── ProfilePage.tsx
└── backend/                   # Python 3.14 + FastAPI + SQLAlchemy 2.0 + rembg + Gemini
    ├── Dockerfile
    ├── requirements.txt
    ├── .env.example
    └── app/
        ├── main.py
        ├── core/
        │   ├── config.py
        │   ├── database.py
        │   └── security.py
        ├── models/
        │   └── models.py
        ├── schemas/
        │   └── schemas.py
        ├── services/
        │   ├── r2_service.py
        │   ├── vision_service.py
        │   ├── styling_service.py
        │   ├── tryon_service.py
        │   ├── weather_service.py
        │   └── packing_engine.py
        └── api/
            └── v1/
                ├── auth.py
                ├── wardrobe.py
                ├── studio.py
                ├── trips.py
                └── billing.py
```

## Executando Localmente

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Configure `VITE_API_URL` (padrão `http://localhost:8000/api/v1`) caso deseje conectar ao backend local. Sem backend ativo, o aplicativo funciona em modo demonstração com catálogo curado.

### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

## Deploy no Railway

1. **Serviço Backend**: aponte o Root Directory para `/backend` (usa `backend/Dockerfile` automaticamente). Configure as variáveis definidas em `backend/.env.example`.
2. **Serviço Frontend**: aponte o Root Directory para `/frontend`, Build Command `npm run build`, Output Directory `dist`, e defina `VITE_API_URL` apontando para a URL pública do backend.
