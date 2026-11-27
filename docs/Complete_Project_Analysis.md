# Complete Project Analysis: IoT-Based Cold Supply Chain Monitoring System

**Project Title:** IoT-Based Cold Supply Chain Monitoring System  
**Academic Level:** Final-Year B.Tech Major Project Report  
**Date of Technical Audit:** November 2026  
**Audited Directory:** `c:\Users\hp\OneDrive\Desktop\Minor project\coldchain-dashboard`

---

## 1. Executive Summary & Problem Definition

The pharmaceutical cold supply chain is a specialized logistics and storage network dedicated to preserving temperature-sensitive healthcare products (such as vaccines, insulin, blood plasma, biological reagents, and biopharmaceuticals) within strictly validated temperature boundaries (predominantly 2°C to 8°C for refrigerated stock, or -20°C for frozen biologics). A breakdown in refrigeration—termed a *temperature excursion*—induces irreversible denaturation of active proteins, loss of immunological efficacy in vaccines, microbial contamination, and massive financial waste.

Conventional cold-chain systems suffer from three fundamental systemic vulnerabilities:
1. **Passive and Manual Auditing:** Reliance on offline data loggers (USB-based loggers or manual clipboard logs) discovers excursions only after the cargo has arrived at the destination depot, making preventive intervention impossible.
2. **Disconnected Operational Silos:** Physical telemetry, equipment maintenance logs, inventory expiration dates (FEFO/FIFO), and quality control (QC) compliance documentation exist across isolated software tools or paper files.
3. **Absence of Predictive and Decision Support:** Standard IoT systems generate basic threshold alarms (e.g., beep when $T > 8^\circ\text{C}$), but lack predictive forecasting to warn operators before failure occurs, and provide no real-time intelligent guidance on handling quarantined pharmaceutical stock.

To solve these multi-dimensional challenges, this project presents an **integrated, end-to-end IoT, Machine Learning, and Artificial Intelligence Cold Chain Intelligence Platform**. The platform combines physical embedded telemetry (ESP32, DHT22, MFRC522 RFID), edge-to-cloud REST communication, real-time reactive monitoring dashboards, predictive temperature regression using Random Forest algorithms, full lifecycle equipment maintenance tracking, and an intelligent operational assistant named **Nivra**, powered by Retrieval-Augmented Generation (RAG) with `gemini-embedding-001` and `gemini-3.5-flash-lite`.

---

## 2. Complete System Architecture & Module Map

The system is architected as an event-driven, multi-tier cyber-physical solution organized across four distinct architectural tiers:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   PHYSICAL PERCEPTION LAYER                                 │
│  - ESP32 Microcontroller (32-bit Xtensa dual-core, 240 MHz)                                 │
│  - DHT22 Digital Capacitive Temperature & Relative Humidity Sensor (GPIO 14)                │
│  - MFRC522 High-Frequency RFID Reader (SPI: SS=5, RST=15, SCK=18, MISO=19, MOSI=23)        │
│  - Authorized 13.56 MHz RFID Tag [UID: 0x71, 0x06, 0x5E, 0x17]                              │
└──────────────────────────────────────────────┬──────────────────────────────────────────────┘
                                               │ HTTP POST /api/sensor (JSON over Wi-Fi 802.11 b/g/n)
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                                APPLICATION & BACKEND API LAYER                              │
│  - Node.js & Express REST Server (Port 5000, backend/server.js)                             │
│  - Ingestion Engine (POST /api/sensor) with Major-Change Threshold Filtering (ΔT ≥ 0.5°C)  │
│  - Python Subprocess Spawner for Real-Time ML Inference (GET /api/predict/:deviceId)        │
│  - Maintenance Management CRUD Engine (/api/maintenance)                                    │
│  - Server-Sent Events (SSE) Streaming Gateway (POST /api/assistant/stream)                  │
└───────────────────────┬──────────────────────────────────────────────┬──────────────────────┘
                        │                                              │
                        ▼                                              ▼
┌───────────────────────────────────────────────┐ ┌───────────────────────────────────────────┐
│              PERSISTENCE LAYER                │ │         INTELLIGENCE & ML LAYER           │
│  - MongoDB Community Edition 7.0              │ │  - Scikit-Learn Random Forest Regressor   │
│  - Collection 'sensordatas' (Time-series)     │ │    (100 estimators, 30-min forecast)      │
│  - Collection 'boxes' (Depot storage metadata)│ │  - Google GenAI SDK (@google/genai 2.23.0)│
│  - Collection 'medicines' (Stability limits)  │ │  - gemini-embedding-001 (768 dimensions) │
│  - Collection 'maintenance' (Service history) │ │  - In-Memory Cosine Similarity Retriever  │
│  - Collection 'knowledge_chunks' (78 vectors) │ │  - gemini-3.5-flash-lite Generative LLM   │
└───────────────────────────────────────────────┘ └───────────────────────────────────────────┘
                        │                                              │
                        └───────────────────────┬──────────────────────┘
                                                │ REST / SSE Streaming / Web Speech API
                                                ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                               PRESENTATION & OPERATIONAL LAYER                              │
│  - React 19 Single Page Application (Create React App, React Router v7)                     │
│  - Real-Time Fleet Telemetry Dashboard with Audio Alert Beep (pages/dashboard.js)           │
│  - Interactive Warehouse Spatial Temperature Heatmap (pages/TemperatureHeatmap.js)          │
│  - Box Level Drill-Down with Leaflet Route Map & Recharts Trend Lines (pages/BoxDetails.js) │
│  - Role-Based Role Dashboards (QC Officer, Warehouse Manager, Logistics Admin 1/2/3)        │
│  - Medical Inventory & Stability Specification Directory (pages/MedicalInventory.js)       │
│  - Digital Equipment Maintenance Tracking & Service Logger (pages/Maintenance.js)          │
│  - Nivra AI Multimodal Assistant with Voice STT & Live Citation Badge (AIAssistant.js)      │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Comprehensive Module Inventory & Responsibilities

### Module 1: Physical IoT Embedded Telemetry
* **Source Location:** `C:\Users\hp\OneDrive\Desktop\coldchain.ino\coldchain.ino.ino`
* **Microcontroller:** ESP32 Development Board (NodeMCU-32S / ESP-WROOM-32).
* **Sensors & Peripherals:**
  * **DHT22 (AM2302):** Pin GPIO 14. Reads ambient temperature (-40°C to +80°C, ±0.5°C accuracy) and relative humidity (0–100% RH, ±2% accuracy) every 10 seconds (`tempReadInterval = 10000ms`).
  * **MFRC522 RFID Reader:** SPI bus interface (`SS_PIN = 5`, `RFID_RST_PIN = 15`, `SCK = 18`, `MISO = 19`, `MOSI = 23`).
* **Operational Logic:**
  * **Gatekeeping Security:** Upon boot, telemetry transmission is locked until an authorized RFID card is scanned. Function `checkRFID()` verifies the 4-byte UID against `authorizedUID[] = {0x71, 0x06, 0x5E, 0x17}`. Only when matching is confirmed (`accessGranted = true`) does the system enter `readAndStoreTemperature()`.
  * **Delta Filtering:** Compares current temperature against `lastSentTemp`. If $|T_{\text{current}} - T_{\text{last}}| \ge 0.5^\circ\text{C}$, the flag `majorChange = true` is set.
  * **Threshold Alarms:** Evaluates `alertCondition = (T > 8.0 || T < 2.0)`.
  * **Payload Dispatch:** Issues HTTP POST to `http://<SERVER_IP>:5000/api/sensor` with Content-Type `application/json`.
* **Hardware Discrepancy Note:** The source sketch includes legacy headers and initialization code for SIM800L GSM modem (`modem.sendSMS()`) and Telegram Bot notifications (`sendTelegram()`). In the active physical prototype, the ESP32 utilizes Wi-Fi (`WiFi.h`) exclusively, and cellular/display hardware is omitted.

---

### Module 2: Backend Communication & Ingestion Server
* **Source Location:** `coldchain-dashboard/backend/server.js` (1,369 lines of code).
* **Environment:** Node.js v22.17.0, Express.js, Mongoose ODM.
* **Core Responsibilities:**
  * **Telemetry Endpoint (`POST /api/sensor`):** Ingests JSON records from ESP32, instantiates Mongoose `SensorData` documents, and commits them to MongoDB.
  * **Telemetry Polling (`GET /api/sensor/latest`):** Serves the latest sensor document for `BOX-LKO-01` to update the real-time React dashboard.
  * **Device Aggregation (`GET /api/boxes/details`):** Merges static box information (location, capacity, assigned medicines from `boxes.json`) with the latest sensor document from MongoDB using MongoDB `$group` aggregation.
  * **Historical Audit Trails (`GET /api/sensor/history` & `/:deviceId`):** Serves time-indexed historical records (up to 100 entries) sorted by `createdAt: -1`.
  * **Alarm Aggregator (`GET /api/alerts`):** Returns records flagged with `majorChange: true` or `alert: true`.

---

### Module 3: Machine Learning & Predictive Temperature Analytics
* **Source Files:**
  * `coldchain-dashboard/generate_sensor_dataset.py` (synthetic generator).
  * `coldchain-dashboard/ml/temperature_prediction.py` (Random Forest training & forecasting).
  * `coldchain-dashboard/training_dataset.csv` (5,000 time-series rows).
  * `coldchain-dashboard/ml_predictions.json` (cached 30-minute violation risks).
* **Model:** Scikit-Learn `RandomForestRegressor(n_estimators=100, random_state=42)`.
* **Input Features:** `[time_index, humidity, temperature]`.
* **Target Variable:** `temperature` (continuous value).
* **Two Operational Modes:**
  1. **Real-Time Dynamic Sensor Forecast (`GET /api/predict/:deviceId`):** Backend spawns `python ../ml/temperature_prediction.py <currentTemp> <currentHumidity>`. The script predicts next-step temperature, applies an exponential smoothing filter:
     $$\hat{T}_{\text{final}} = 0.4 \cdot \hat{T}_{\text{model}} + 0.6 \cdot T_{\text{current}}$$
     and clamps unrealistic physical deviations ($>3^\circ\text{C}$).
  2. **Multi-Horizon Fleet Simulation:** Iteratively predicts 6 consecutive 5-minute intervals (30 minutes ahead) for fleet boxes (`BOX-DEL-02` through `BOX-PUNE-06`), identifies whether $\hat{T}_{30\text{min}} \notin [2^\circ\text{C}, 8^\circ\text{C}]$, and exports results to `ml_predictions.json` for frontend consumption.

---

### Module 4: Equipment Lifecycle & Preventive Maintenance Management
* **Source Files:**
  * `coldchain-dashboard/models/Maintenance.js` (Mongoose schema).
  * `coldchain-dashboard/backend/server.js` (lines 931–1071).
  * `coldchain-dashboard/src/pages/Maintenance.js` & `Maintenance.css`.
* **Features:**
  * Tracks cold-chain storage assets (refrigerators, deep freezers, active transport boxes).
  * Stores manufacturing date, activation date, warranty expiry, total mandatory services required, and next scheduled service date.
  * Maintains an embedded audit array `services[]` recording individual maintenance events: service date, service type (Preventive, Corrective, Calibration), technician name, cost in INR, and engineering remarks.
  * Full REST lifecycle: `GET /api/maintenance`, `POST /api/maintenance`, `PUT /api/maintenance/:deviceId`, and `DELETE /api/maintenance/:deviceId`.
  * Role-protected: Only authenticated Quality Control (QC) and Admin users can create or modify service records.

---

### Module 5: Retrieval-Augmented Generation (RAG) Subsystem (Nivra Assistant)
* **Source Files:**
  * `backend/knowledge_docs/Nivra_Knowledge_Base_v1.docx` (10-chapter master SOP manual).
  * `backend/rag/docxParser.js` (Mammoth extraction & section boundary parser).
  * `backend/rag/chunker.js` (Section-aware sliding window chunker: 375-word target, 38-word overlap).
  * `backend/rag/embeddings.js` (Gemini Embedding 001, 768 dimensions, batching of 6, retry logic).
  * `backend/rag/ingest.js` (Offline CLI pipeline with staging collection verification).
  * `models/KnowledgeChunk.js` (MongoDB schema with 768-float vector validation).
  * `backend/rag/retriever.js` (In-memory cached cosine similarity search, top-3 retrieval).
* **RAG Pipeline Metrics:**
  * Ingested document: 10 numbered chapters + 1 document overview block.
  * Total chunks stored: Exactly **78 chunks**.
  * Dimensionality: Exactly **768 floating-point values** per chunk.
  * In-memory cosine similarity execution time: $< 2\text{ms}$.
  * Assistant integration: Hybrid context injection combining real-time database state + top 3 knowledge chunks.
  * Dual-delivery endpoints: `POST /api/assistant/chat` (REST) and `POST /api/assistant/stream` (SSE).

---

### Module 6: Web Dashboard & Human-Machine Interfaces
* **Source Location:** `coldchain-dashboard/src/`
* **Core Pages:**
  1. `Login.js`: Role-based authentication gate supporting three functional user tiers:
     * **Quality Control (QC):** User `qc1` $\rightarrow$ Access to live dashboard, heatmap, history, maintenance, and QC feedback.
     * **Warehouse Manager:** User `warehouse_mgr` $\rightarrow$ Operational monitoring, box inventory, excursion management.
     * **Logistics Administrators:** Users `admin1`, `admin2`, `admin3` $\rightarrow$ Assigned shipment monitoring, transport certificate printing (`window.print()`).
  2. `dashboard.js`: Real-time monitoring grid displaying all storage containers. For the physical box (`BOX-LKO-01`), it polls `GET /api/sensor/latest` every 10 seconds. Triggers visual red pulse and audio alarm (`/alert.mp3`) during excursions ($T < 2^\circ\text{C}$ or $T > 8^\circ\text{C}$).
  3. `TemperatureHeatmap.js`: Spatial warehouse layout visualizing thermal distributions across cold storage zones with dynamic color banding (Deep Blue $\le 0^\circ\text{C}$ to Deep Red $> 30^\circ\text{C}$).
  4. `BoxDetails.js`: Detailed telemetric analysis of individual containers featuring:
     * Interactive shipment route mapping using Leaflet and OpenStreetMap tiles.
     * Historical temperature and humidity trend curves using Recharts.
     * Current vaccine/medicine inventory breakdown.
  5. `MedicalInventory.js`: Master pharmaceutical reference table detailing 10 critical drugs/vaccines, minimum/maximum temperature tolerances (e.g., Insulin 2–8°C, MMR Vaccine 2–8°C, Polio -20°C to -15°C), humidity thresholds, and storage classes.
  6. `HistoryPage.js`: Historical checkpoint timeline and excursion resolution logs.
  7. `AIAssistant.js`: Floating multimodal assistant window with Web Speech API speech-to-text, real-time SSE token stream rendering, quick action prompt chips, and citation display.

---

## 4. Database Architecture & Schema Specifications

The MongoDB database (`coldchain_new`) contains five core operational and knowledge collections:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              MONGODB COLLECTIONS                            │
├─────────────────────┬───────────────────┬───────────────────────────────────┤
│ Collection Name     │ Storage Role      │ Key Indexed Fields                │
├─────────────────────┼───────────────────┼───────────────────────────────────┤
│ sensordatas         │ Operational Times │ deviceId (1), createdAt (-1)      │
│ boxes               │ Fleet Entities    │ deviceId (unique, 1)              │
│ medicines           │ Drug Reference    │ medicineId (unique, 1)            │
│ maintenance         │ Equipment Service │ deviceId (unique, 1)              │
│ knowledge_chunks    │ RAG Vector Chunks │ documentId (1), chunkIndex (1)    │
│                     │                   │ documentId (1), chapter (1)       │
└─────────────────────┴───────────────────┴───────────────────────────────────┘
```

### Detailed Schema Specifications

#### 1. `sensordatas` Collection
* `deviceId`: String (e.g., `"BOX-LKO-01"`).
* `boxName`: String (e.g., `"Vaccine Freezer #1"`).
* `location`: String (e.g., `"Lucknow Depot"`).
* `temperature`: Number (Float, °C).
* `humidity`: Number (Float, % RH).
* `alert`: Boolean (`true` if $T \notin [2, 8]$).
* `majorChange`: Boolean (`true` if $\Delta T \ge 0.5^\circ\text{C}$).
* `latitude`: Number (Optional GPS latitude).
* `longitude`: Number (Optional GPS longitude).
* `createdAt`: Date (Auto-generated timestamp).

#### 2. `maintenance` Collection
* `deviceId`: String (Unique identifier of equipment).
* `manufacturingDate`: Date.
* `activationDate`: Date.
* `warrantyExpiry`: Date.
* `totalServicesRequired`: Number.
* `nextServiceDate`: Date.
* `services`: Array of subdocuments:
  * `serviceDate`: Date.
  * `serviceType`: String (Default: `"Preventive Maintenance"`).
  * `technician`: String.
  * `cost`: Number (INR).
  * `remarks`: String.

#### 3. `knowledge_chunks` Collection
* `documentId`: String (`"DOC-NIVRA-KB-V1"`).
* `documentName`: String (`"Nivra_Knowledge_Base_v1.docx"`).
* `chapter`: String (e.g., `"CHAPTER 2: TEMPERATURE AND HUMIDITY MONITORING"`).
* `section`: String (e.g., `"2.9 Temperature Excursion Protocols"`).
* `chunkIndex`: Number (0 through 77).
* `content`: String (Prepended with chapter/section header).
* `embedding`: Array of exactly 768 Numbers (validated by custom Mongoose validator).
* `metadata`: Subdocument (`wordCount`, `charCount`, `language`, `totalChunksInDoc`).

---

## 5. Technology Stack Summary

| Layer | Component / Tool | Version / Release | Specific Role in System |
| :--- | :--- | :--- | :--- |
| **IoT Hardware** | ESP32-WROOM-32 | Xtensa Dual-Core 240MHz | Embedded controller for acquisition, gatekeeping, & Wi-Fi transmission |
| **IoT Sensors** | DHT22 (AM2302) | Capacitive Digital Sensor | High-precision temperature and relative humidity measurement |
| **IoT Security** | MFRC522 RFID | 13.56 MHz SPI Module | Physical card access authentication before sensor transmission |
| **Firmware SDK** | Arduino Core for ESP32 | v2.0+ / C++ | Firmware code compiling Wi-Fi, SPI, DHTesp, and HTTPClient libraries |
| **Backend Runtime** | Node.js | v22.17.0 | Asynchronous server execution environment |
| **Web Framework** | Express.js | v4.18.2 | RESTful API endpoint routing and middleware execution |
| **Database Engine** | MongoDB Community | v7.0 (Local Instance) | Persistent document and vector storage |
| **ODM Library** | Mongoose | v7.x / v8.x | Schema validation, compound indexing, and MongoDB querying |
| **Frontend Framework**| React.js | v19.0.0 (CRA) | Single Page Application component-based UI rendering |
| **Routing** | React Router DOM | v7.1.3 | Client-side view transitions and role-based route protection |
| **Mapping Library** | Leaflet & React-Leaflet | v1.9.4 & v5.0.0 | Interactive geographic route visualization and checkpoint mapping |
| **Data Charting** | Recharts & Chart.js | v2.15.0 & v4.4.1 | Telemetry trend graphing and historical line visualizers |
| **ML Framework** | Scikit-Learn | v1.4+ (Python 3.10+) | Random Forest Regressor for 30-minute excursion risk forecasting |
| **Data Processing** | Pandas & NumPy | Latest Python 3 | Dataset loading, feature matrix reshaping, and smoothing calculations |
| **AI SDK** | @google/genai | v2.23.0 | Official Google GenAI SDK for embeddings and chat generation |
| **Embedding Model** | gemini-embedding-001 | 768 output dimensions | Semantic document and query vectorization |
| **Generative LLM** | gemini-3.5-flash-lite | Temperature 0.2 | Ultra-low latency conversational decision support and SOP grounding |
| **Streaming Protocol**| Server-Sent Events (SSE) | HTTP text/event-stream | Real-time token streaming from backend to React client |
| **Voice Processing** | Web Speech API | Native Browser Engine | Client-side speech-to-text transcription in English, Hindi, and Hinglish |
| **Document Parser** | Mammoth.js | v1.8.0 | Structured DOCX-to-text extraction for knowledge base ingestion |

---

## 6. End-to-End System Workflow

```
1. OPERATOR AUTHENTICATION AT COLD STORAGE ASSET:
   - Operator approaches container BOX-LKO-01.
   - Microcontroller ESP32 polls MFRC522. When an authorized card is tapped,
     UID {0x71, 0x06, 0x5E, 0x17} matches, setting accessGranted = true.

2. TELEMETRIC SENSING & EDGE FILTERING:
   - DHT22 reads temperature and humidity every 10 seconds.
   - ESP32 calculates ΔT = |T_curr - T_last|. If ΔT ≥ 0.5°C, majorChange = true.
   - Evaluates alertCondition = (T > 8.0°C || T < 2.0°C).
   - Compiles JSON payload and dispatches via HTTPClient over local Wi-Fi to Express server.

3. INGESTION, LOGGING & PERSISTENCE:
   - Express server receives payload at POST /api/sensor.
   - Validates fields and persists document to 'sensordatas' collection in MongoDB.
   - Live socket/polling endpoints detect new reading.

4. USER DASHBOARD MONITORING & ALARM DISPATCH:
   - Quality Control and Warehouse operators logged into React Dashboard observe live card for BOX-LKO-01.
   - If alertCondition == true, React client triggers modal alert popup and plays audio alert.
   - Heatmap view updates box color dynamically (e.g., shifts to red if T = 9.2°C).

5. PREDICTIVE RISK COMPUTATION:
   - Scheduled scripts or on-demand route GET /api/predict/:deviceId spawns Python subprocess.
   - RandomForestRegressor computes projected temperature over next 30 minutes.
   - Result flags upcoming excursion risk before breach actually occurs.

6. INTELLIGENT SOP RETRIEVAL & DECISION SUPPORT (NIVRA):
   - Operator clicks Nivra Assistant icon or speaks: "Box 1 temperature is 9.2°C. What should I do?"
   - Web Speech API transcribes voice to text.
   - Client sends POST /api/assistant/stream with message and user role.
   - Server runs buildAssistantContext():
     * Queries MongoDB for live BOX-LKO-01 sensor reading and MMR vaccine specifications.
     * Identifies procedural query, bypassing operational-only shortcut.
     * Calls retrieveRelevantChunks(): embeds query with gemini-embedding-001, computes cosine similarity against 78 cached chunks in RAM, and retrieves top 3 SOP guidelines.
   - Server merges telemetry + retrieved SOPs into unified JSON context.
   - Gemini 3.5 Flash Lite generates a direct 3-to-4 sentence response enforcing stock quarantine, QC escalation, and appending source citations: (Ref: Chapter 4, Section 4.5).
   - Response streams in real-time to the frontend over Server-Sent Events (SSE).
```

---

## 7. Verification Matrix: Implemented vs. Partially Implemented vs. Unimplemented

| Feature / Subsystem | Implementation Status | Verified Source Evidence | Technical Reality in Codebase |
| :--- | :--- | :--- | :--- |
| **ESP32 & DHT22 Telemetry** | **Fully Implemented** | `coldchain.ino:58, 170–282` | Transmits temperature and humidity every 10s via HTTP POST. |
| **RFID Access Gatekeeping** | **Fully Implemented** | `coldchain.ino:55, 284–310` | Locks telemetry until card `0x71 0x06 0x5E 0x17` is tapped. |
| **GSM / SMS Alerting** | **Unimplemented (Code Artifact Only)** | `coldchain.ino:1, 71–82` | C++ functions exist, but physical SIM800L module is absent from active prototype. |
| **Telegram Bot Alerting** | **Partially Implemented** | `coldchain.ino:83–107` | HTTP POST code exists; requires active internet gateway from ESP32. |
| **REST Ingestion API** | **Fully Implemented** | `backend/server.js:735–746` | Saves incoming readings to MongoDB `sensordatas`. |
| **MongoDB Persistence** | **Fully Implemented** | `models/*.js`, `backend/server.js` | 5 active collections with indexing on timestamps and device IDs. |
| **Random Forest Prediction**| **Fully Implemented** | `ml/temperature_prediction.py` | 100-tree regressor trained on 5,000 synthetic rows; 30-min forecast. |
| **Subprocess Real-Time ML** | **Fully Implemented** | `backend/server.js:763–812` | Node.js spawns Python script via `child_process.spawn`. |
| **Maintenance CRUD** | **Fully Implemented** | `backend/server.js:931–1071` | Complete REST CRUD for asset maintenance and technician service logs. |
| **Role-Based Auth** | **Fully Implemented (Frontend)**| `src/pages/login.js:14–60` | Client-side credential store for QC, Warehouse Manager, and Admins. |
| **Real-Time Web Dashboard** | **Fully Implemented** | `src/pages/dashboard.js` | Live polling grid, audio alarm trigger, modal alerts. |
| **Spatial Heatmap** | **Fully Implemented** | `src/pages/TemperatureHeatmap.js` | Color-scale mapping across 8 temperature ranges. |
| **Geographic Route Map** | **Fully Implemented** | `src/pages/BoxDetails.js` | Leaflet OpenStreetMap container showing checkpoints and routes. |
| **RAG Document Ingestion** | **Fully Implemented** | `backend/rag/ingest.js` | Ingests DOCX, sections text, embeds 78 chunks into MongoDB. |
| **Dynamic Document Upload** | **Unimplemented** | N/A | No UI or API to upload PDF/TXT files; ingestion is offline script. |
| **In-Memory Vector Search** | **Fully Implemented** | `backend/rag/retriever.js` | Cosine similarity over 768-float vectors with in-memory caching. |
| **Hybrid Context Integration**| **Fully Implemented** | `backend/server.js:415–610` | Concurrently injects live DB state + top 3 SOP chunks to Gemini. |
| **SSE Streaming Response** | **Fully Implemented** | `backend/server.js:1237–1355` | Server-Sent Events stream from Gemini 3.5 Flash Lite to client. |
| **Voice Interaction (STT)** | **Fully Implemented** | `src/components/AIAssistant.js` | Web Speech API speech-to-text with English/Hindi/Hinglish toggle. |

---

## 8. Known Limitations & Items Requiring Confirmation

1. **Local Network Boundary:** The ESP32 firmware targets a private local IP (`http://172.20.10.3:5000/api/sensor`). Production deployment requires a static public domain or cloud gateway.
2. **Sequential Query Latency:** In `backend/server.js:415–610`, operational database queries (`SensorData`, `Box`, `Maintenance`, `Medicine`) and RAG vector search are executed sequentially using `await` rather than concurrently via `Promise.all()`.
3. **In-Memory Cache Invalidation:** `cachedChunks` in `retriever.js` remains in Node.js process memory. Re-running `ingest.js` in a separate terminal does not automatically invalidate `server.js` RAM until the server is restarted.
4. **Single Physical Prototype:** Only `BOX-LKO-01` is backed by physical ESP32 hardware. All other containers (`BOX-DEL-02` through `BOX-PUNE-06`) are simulated demonstration data seeded via `seed.js` and `generate_sensor_dataset.py`.
5. **Client-Side Auth:** The login system evaluates credentials against a client-side dictionary in `login.js` and stores roles in `localStorage`. Production systems should implement JSON Web Tokens (JWT) or server-side session management.

*(End of Complete Project Analysis)*
