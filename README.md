<div align="center">

# 🌱 CitySprout

**AI-assisted urban farming: upload a photo of your balcony, terrace or backyard and get ranked, explainable crop recommendations.**

[![Live Demo](https://img.shields.io/badge/Live-city--sprout--pro.vercel.app-41611B?style=for-the-badge&logo=vercel&logoColor=white)](https://city-sprout-pro.vercel.app/)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![MUI](https://img.shields.io/badge/MUI-6-007FFF?logo=mui&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20+-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-8E75B2?logo=googlegemini&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)

**Frontend (this repo)** · [Backend repo](https://github.com/Harshavbb/citysprout_backend)

</div>

---

## 📖 Overview

Most people who want to grow food in a city don't know what will actually grow in their space. CitySprout closes that gap: a user uploads a photo of their growing space, describes their conditions (sunlight, water, area, maintenance effort, season), and receives a ranked shortlist of crops with a **plain-language explanation for every score**.

This repository is the **React frontend**. It talks to a separate **Node.js / Express / MongoDB REST API** ([citysprout_backend](https://github.com/Harshavbb/citysprout_backend)) that orchestrates Google Gemini Vision and a deterministic scoring engine.

### What makes the recommendation engine interesting

| Idea | How it is implemented |
| --- | --- |
| **LLM for perception, code for decisions** | Gemini only *describes what it sees*. Crop ranking is done by a deterministic, unit-testable scoring engine, so results are reproducible and auditable instead of being free-form LLM output. |
| **Schema-constrained AI output** | Gemini is called with `responseMimeType: "application/json"`, a strict `responseSchema` with enum-restricted fields, and `temperature: 0.2`. The backend parses and validates the JSON before using it. |
| **Prompt-injection-aware vision prompt** | The prompt forbids inferring sunlight or water from the image, forbids recommending crops in the vision step, and instructs the model not to treat text or objects inside the image as instructions. |
| **Honest uncertainty** | Factors with no reliable crop data are marked *unassessed* instead of being scored as failures. Every result reports `evidenceCoverage` and a confidence level next to the match score. |
| **Explainability** | Each crop carries a per-factor `scoreBreakdown` and human-readable `reasons[]`, which the UI displays. |

---

## ✨ Features

- **AI Space Analysis**: upload a photo (JPG, PNG, WEBP, up to 5 MB), set sunlight hours, water availability, area, maintenance preference and optional growing season, and receive:
  - the detected space type (balcony, terrace, backyard, indoor, windowsill), visible features and potential constraints
  - suggested growing methods (container, vertical, raised beds, hydroponics, indoor)
  - the top 5 ranked crops with match score, evidence coverage, confidence and reasons
  - warnings (for example poor image quality, no season selected, incomplete crop data)
- **JWT authentication**: signup, login and a protected profile with editable name, contact and address
- **Expert consultation catalogue**: services fetched live from the API
- **Saved analyses** (backend): every analysis is persisted per user and can be listed or deleted through the API
- **Polished editorial UI**: custom MUI theme, Framer Motion animations, and a responsive layout built around a green earthy palette

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend · React 19 SPA on Vercel"]
        UI["Pages<br/>Home · Services · Space Analysis<br/>Login · Signup · Profile"]
        Cfg["config/api.js<br/>VITE_API_URL"]
        LS[("localStorage<br/>token · userId · username")]
        UI --> Cfg
        UI <--> LS
    end

    subgraph Server["Backend · Node.js + Express 5"]
        direction TB
        MW["Middleware<br/>CORS · JSON · Multer · JWT guard"]
        Ctl["Controllers<br/>auth · farming · vision"]
        Vis["visionService<br/>Gemini Vision"]
        Rec["recommendationService<br/>weighted scoring engine"]
        KB[("cropKnowledgeBase<br/>9 crops")]
        MW --> Ctl
        Ctl --> Vis
        Ctl --> Rec
        Rec --> KB
    end

    DB[("MongoDB<br/>users · analyses")]
    Gemini["Google Gemini API<br/>gemini-2.5-flash"]

    Cfg -- "REST / JSON · multipart" --> MW
    Ctl <--> DB
    Vis -- "image + JSON schema" --> Gemini
```

| Repository | Responsibility | Stack |
| --- | --- | --- |
| [**CitySprout_pro**](https://github.com/Harshavbb/CitySprout_pro) (this repo) | UI, routing, session handling, API client | React 19, Vite 6, MUI 6, React Router 7, Axios, Framer Motion |
| [**citysprout_backend**](https://github.com/Harshavbb/citysprout_backend) | REST API, auth, AI orchestration, scoring, persistence | Node.js (ES modules), Express 5, Mongoose 9, Gemini via `@google/genai`, Multer, bcryptjs, JWT |

### Analysis request lifecycle

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React (SpaceAnalysis)
    participant API as Express API
    participant G as Gemini Vision
    participant R as Scoring Engine
    participant DB as MongoDB

    U->>FE: Upload photo + conditions
    FE->>FE: Validate (image present, sunlight 0-24, area > 0)
    FE->>API: POST /api/farming/analyze (multipart/form-data)
    API->>API: Validate image, user_id, enums, ranges
    API->>G: Image + prompt + responseSchema (temp 0.2)
    G-->>API: Structured JSON (space type, methods, constraints...)
    API->>R: analyzeSpace(vision, user conditions)
    R->>R: Filter crops by space type, score 7 factors, rank
    R-->>API: Top 5 crops + warnings + notes
    API->>DB: Save Analysis document
    API-->>FE: { analysisId, vision, recommendations }
    FE-->>U: Space profile, ranked crops, reasons, warnings
```

---

## 🧮 Recommendation Engine

### 1. Eligibility filter
Only crops whose `spaceTypes` include the detected space type (balcony, terrace, backyard, indoor, windowsill) are scored.

### 2. Seven weighted factors

| Factor | Weight | Scoring rule |
| --- | :---: | --- |
| Sunlight | 25 | `0` below the crop's minimum hours; `1` at or above ideal hours; otherwise `0.75 + 0.25 × (hours − min) / (ideal − min)` |
| Water access | 15 | Crop-specific compatibility value for `reliable`, `intermittent` or `limited` |
| Growing method | 15 | `1` if the crop supports at least one method Gemini suggested for the space |
| Season | 15 | `1` if the crop is listed for the selected season (rabi, kharif, zaid, perennial) |
| Available area | 10 | `1` if area ≥ the crop's minimum, else `0` |
| Growing space | 10 | `1` if the space type is listed for the crop |
| Maintenance | 10 | `1` if the crop's maintenance level matches the user's preference |

### 3. Evidence-aware scoring

```
assessed        = factors with data for this crop and these inputs
evidenceCoverage = Σ weight(f)                    for f in assessed       (0-100)
matchScore       = round( Σ weight(f) × fit(f) )  for f in assessed       (0-100)
assessedMatch    = round( matchScore / evidenceCoverage × 100 )
```

Unknown factors never count as failures; they simply lower `evidenceCoverage`.

### 4. Confidence

| Level | Condition |
| --- | --- |
| `high` | coverage ≥ 80 **and** crop data confidence is `high` |
| `moderate` | coverage ≥ 60 **and** data confidence is `high` or `moderate` |
| `low` | everything else |

### 5. Ranking
Sort by `evidenceCoverage` (desc), then `matchScore` (desc), then `assessedMatch` (desc), then crop name. The top 5 are returned.

### Example (real engine output)
Input: balcony photo, 8 h sunlight, reliable water, 30 sq ft, low maintenance, kharif season.

```json
{
  "crop": "Tomato",
  "matchScore": 50,
  "assessedMatch": 100,
  "evidenceCoverage": 50,
  "recommendationConfidence": "low",
  "scoreBreakdown": {
    "sunlight": 100, "water": null, "area": null,
    "space": 100, "growingMethod": 100, "maintenance": null, "season": null
  },
  "reasons": [
    "Sunlight meets the recorded crop requirement.",
    "Listed as suitable for this growing space.",
    "Supports at least one visually suggested growing method.",
    "4 factor(s) could not be assessed due to incomplete crop data or missing inputs."
  ]
}
```

> **Current scope.** The knowledge base covers 9 crops (tomato, chilli, spinach, mint, coriander, lettuce, okra, microgreens, basil). Water compatibility, minimum area and maintenance requirements are not yet filled in for any crop, and seasonal and sunlight data exist only for some. The engine reports this openly through `evidenceCoverage` and `low` confidence rather than guessing. Completing the dataset is the main roadmap item.

---

## 🖥️ Frontend

### Routes

| Path | Component | Purpose |
| --- | --- | --- |
| `/` | `HeroSection`, `Features`, `HowItWorks`, `CTASection` | Landing page |
| `/services` | `Services` (embeds `SpaceAnalysis` and `AvailableServices`) | Platform tools and consultation catalogue |
| `/analyze` | `SpaceAnalysis` | Standalone AI space analysis |
| `/signup` | `Signup` | Registration |
| `/login` | `Login` | Authentication; stores the session in `localStorage` |
| `/profile` | `Profile` | View and edit name, contact and address; logout |
| `/about` | `About` | Mission and team story |
| `/blog` | `Blog` | Placeholder |

### Session handling
- `POST /api/auth/login` returns `{ token, user }`. The app stores `token`, `userId` and `username` in `localStorage`.
- `Profile` sends `Authorization: Bearer <token>` and redirects to `/login` when no session exists.
- The analyzer reads `userId` from storage and sends it as `user_id` with the multipart request.
- Logging out clears the three keys and notifies other components through a `storage` event so the hero greeting updates immediately.

### API client
A single `src/config/api.js` resolves the base URL from `VITE_API_URL` and falls back to `http://localhost:5000`. Uploads use Axios with `FormData`; auth and profile calls use `fetch`.

### Project structure

```
CitySprout_pro/
├── index.html
├── vite.config.js
├── vercel.json                  # SPA rewrite so deep links resolve to index.html
├── eslint.config.js
└── src/
    ├── main.jsx                 # Entry point, Poppins font weights
    ├── App.jsx                  # MUI theme, router, route table
    ├── config/
    │   └── api.js               # API base URL (VITE_API_URL)
    ├── components/
    │   ├── Navbar.jsx
    │   ├── Footer.jsx
    │   ├── HeroSection.jsx      # Personalised greeting from the stored username
    │   ├── Features.jsx
    │   ├── HowItWorks.jsx
    │   ├── CTASection.jsx
    │   ├── Profile.jsx          # Authenticated profile view and editor
    │   └── ...                  # Landing-page sections
    ├── SpaceAnalysis.jsx        # Upload form + results panel
    ├── Services.jsx             # Services page shell
    ├── AvailableServices.jsx    # Consultation catalogue from the API
    ├── Login.jsx / Signup.jsx
    ├── About.jsx / Blog.jsx
    └── assets/                  # Illustrations and imagery
```

---

## 🔌 Backend API (summary)

Full reference lives in the [backend README](https://github.com/Harshavbb/citysprout_backend#readme).

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/api/auth/signup` | – | Register (bcrypt-hashed password) |
| `POST` | `/api/auth/login` | – | Returns a 7-day JWT |
| `GET` | `/api/auth/user/profile` | Bearer | Current user's profile |
| `PUT` | `/api/auth/user/profile/update` | Bearer | Update name, contact, address |
| `POST` | `/api/farming/analyze` | – | **Full pipeline**: vision, scoring, persistence |
| `POST` | `/api/farming/vision` | – | Vision analysis only |
| `POST` | `/api/farming/upload` | – | Upload an image, returns its URL |
| `GET` | `/api/farming/history/:userId` | – | Saved analyses, newest first |
| `DELETE` | `/api/farming/history/:analysisId` | – | Delete a saved analysis |
| `GET` | `/api/consultations/services` | – | Consultation catalogue |

`POST /api/farming/analyze` fields (multipart): `file`, `user_id`, `sunlight` (0-24), `water_availability` (`reliable` / `intermittent` / `limited`), `available_area` (> 0, sq ft), `maintenance` (`low` default / `medium` / `high`), `season` (optional: `rabi` / `kharif` / `zaid` / `perennial`).

Validation failures return `400` with `{ success: false, message }`; unexpected or AI failures return `500` with a generic message so internals are not leaked.

---

## 🚀 Getting Started

### Prerequisites
- Node.js **20.6+**
- A MongoDB instance (local or [Atlas](https://www.mongodb.com/atlas))
- A [Gemini API key](https://aistudio.google.com/apikey)

### 1. Start the backend

```bash
git clone https://github.com/Harshavbb/citysprout_backend.git
cd citysprout_backend
npm install
```

Create `.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/citysprout
JWT_SECRET=replace_with_a_long_random_string
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash   # optional
```

```bash
npm run dev      # nodemon --env-file=.env src/server.js
```

> For local runs use `npm run dev` (or `node --env-file=.env src/server.js`). The `--env-file` flag loads the variables before the modules that read them are imported. Hosting platforms that inject environment variables work with `npm start`.

### 2. Start the frontend

```bash
git clone https://github.com/Harshavbb/CitySprout_pro.git
cd CitySprout_pro
npm install
```

Create `.env`:

```env
VITE_API_URL=http://localhost:5000
```

```bash
npm run dev      # http://localhost:5173
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

---

## ☁️ Deployment

| Piece | Host | Notes |
| --- | --- | --- |
| Frontend | **Vercel** | Framework preset *Vite*. Set `VITE_API_URL` to the deployed backend URL. `vercel.json` rewrites every path to `index.html` so React Router deep links survive a refresh. |
| Backend | Any Node 20+ host | Set `PORT`, `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in the host's environment settings. |
| Database | MongoDB Atlas | Allow the backend host's IP in the Atlas network access list. |

---

## 🛣️ Roadmap

- [ ] **Complete the crop knowledge base**: water compatibility, minimum area, maintenance and seasonal data for all crops, then add more crops, so confidence can rise above `low`
- [ ] **Authenticate the farming endpoints** and derive the user from the JWT instead of accepting `user_id` from the client
- [ ] **Analysis history UI** (the API already supports listing and deleting)
- [ ] **Consultation booking flow** behind the *Book Now* action
- [ ] **Centralised error middleware** and request validation schemas (Zod / Joi)
- [ ] **Persist uploaded image URL** with each analysis for a visual history
- [ ] **Automated tests**: unit tests for the scoring engine, API tests with Supertest, component tests with Vitest + React Testing Library
- [ ] **Route-level code splitting** to reduce the initial bundle
- [ ] **Rate limiting and Helmet** on the API

---

## 👨‍💻 Author

**Harshavardhan Bandarupalli**

[![GitHub](https://img.shields.io/badge/GitHub-Harshavbb-181717?logo=github)](https://github.com/Harshavbb)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/harshavardhan-bandarupalli-a5641b247)
[![Email](https://img.shields.io/badge/Email-harsha.vbb%40gmail.com-D14836?logo=gmail&logoColor=white)](mailto:harsha.vbb@gmail.com)

---

<div align="center">

🌿 Cultivating greener cities, one space at a time.

</div>
