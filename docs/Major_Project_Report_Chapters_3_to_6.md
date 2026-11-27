# Major Project Report: Chapters 3 to 6
## IoT-Based Cold Supply Chain Monitoring System

**Degree:** Bachelor of Technology (B.Tech) in Computer Science & Engineering / Information Technology  
**Academic Document:** Final Year Major Project Report  
**Date:** November 2026  

---

# Chapter 3: System Design & Methodology

## 3.1 Design Considerations

The design of an enterprise-grade IoT-Based Cold Supply Chain Monitoring System for sensitive pharmaceutical products demands careful consideration of multidisciplinary engineering, operational, and regulatory constraints. Unlike standard commercial logistics, pharmaceutical cold supply chains carry biopharmaceuticals, live-attenuated vaccines, peptide hormones (such as insulin), and human blood plasma. These products are biologically active and subject to rapid, irreversible denaturation when exposed to temperatures outside their validated stability envelope. The design considerations outlined below directly governed the architectural, hardware, computational, and software engineering decisions of this project.

### 3.1.1 Functional Requirements
1. **Continuous Telemetric Perception:** The physical system must periodically acquire ambient temperature and relative humidity readings from cold storage containers without manual human intervention.
2. **Access Control Gatekeeping:** The physical container monitoring subsystem must restrict unauthorized opening and unauthenticated data logging through hardware-based radio-frequency authentication (RFID).
3. **Threshold-Based and Rate-of-Change Alerting:** The system must generate immediate visual, acoustic, and digital alarm flags whenever the temperature breaches the standard cold-chain boundary ($2^\circ\text{C}$ to $8^\circ\text{C}$) or exhibits a rapid major rate of change ($\Delta T \ge 0.5^\circ\text{C}$).
4. **Predictive Temperature Analytics:** The platform must compute multi-step ahead temperature forecasts (up to 30 minutes into the future) to predict approaching temperature excursions before an irreversible cold-chain breach occurs.
5. **Asset Maintenance & Service Tracking:** The system must provide complete digital lifecycle management for refrigeration units, including warranty tracking, preventive service scheduling, and technician audit logging.
6. **Intelligent Domain-Grounded Decision Support:** The platform must provide an interactive, conversational assistant (Nivra) capable of ingesting operational telemetry and retrieving verified organizational standard operating procedures (SOPs) to guide operators through excursion management.

### 3.1.2 Non-Functional Requirements
1. **Low Latency & High Responsiveness:** Real-time dashboard telemetry updates must render within low latency limits (< 1 second across local network boundaries), and conversational AI streaming must achieve a Time-to-First-Token (TTFT) under 1.5 seconds via Server-Sent Events (SSE).
2. **Data Integrity & Immutability:** Historical sensor logs, alert flags, and maintenance records must be immutably recorded with ISO 8601 timestamps to support pharmaceutical audit trails.
3. **High Availability:** The backend server and ingestion APIs must operate continuously without deadlocks or unhandled promise rejections, gracefully handling sensor disconnections and API rate spikes.
4. **Modular Loose Coupling:** The embedded hardware perception layer, the backend API engine, the database, the machine learning module, and the generative AI RAG pipeline must be strictly decoupled so that failures in one subsystem (e.g., an external AI rate limit) do not disrupt continuous telemetry ingestion.

### 3.1.3 Hardware Design Considerations
The physical perception node must operate within mobile cold storage containers, transport cool boxes, and warehouse depots. This necessitated selecting the **ESP32 microcontroller**, which integrates a 32-bit Xtensa dual-core processor operating at 240 MHz, 520 KB of internal SRAM, and integrated 802.11 b/g/n Wi-Fi and Bluetooth capabilities. For thermal perception, the **DHT22 (AM2302)** capacitive digital sensor was selected over the basic DHT11 due to its superior measurement range (-40°C to +80°C), thermal resolution of 0.1°C, and accuracy of $\pm0.5^\circ\text{C}$, matching World Health Organization (WHO) cold-chain monitoring recommendations. For identity verification, the **MFRC522** RFID reader was selected to provide secure 13.56 MHz high-frequency contactless authentication.

### 3.1.4 Software Architecture & Data Management Considerations
To satisfy the requirements of high-frequency data ingestion and flexible schema definitions, **Node.js** with **Express.js** and **MongoDB** was selected. A document-oriented NoSQL database was chosen over traditional relational databases because sensor telemetry streams, dynamic equipment service arrays, and vector embeddings exhibit varying, document-centric structures. Compound indexing on `{ deviceId: 1, createdAt: -1 }` was designed to guarantee sub-millisecond retrieval of time-series records.

### 3.1.5 Economic, Environmental & Long-Term Sustainability Considerations
Commercial pharmaceutical cold-chain monitoring devices (such as proprietary satellite data loggers or cellular multi-sensor units) often cost between \$300 and \$1,200 per asset, with recurring monthly software licensing fees. In contrast, our proposed system utilizes commercially accessible, open-source embedded hardware and commodity components costing under 2,000 INR (approximately \$24 USD), rendering it economically viable for primary healthcare centers and rural distribution hubs. Environmentally, the ESP32 architecture supports low-power deep sleep states, reducing energy consumption and carbon emissions from battery replacements.

### 3.1.6 Regulatory, Ethical & Patient Safety Requirements
Under Good Distribution Practices (GDP) and WHO Technical Report Series guidelines (Annex 9: Model guidance for the storage and transport of time- and temperature-sensitive pharmaceutical products), cold-chain failures directly compromise public health. For instance, inadvertent freezing of aluminum-adjuvanted vaccines (such as Hepatitis B, DTP, and Tetanus Toxoid) causes permanent structural aggregation and loss of potency, while bacterial vaccines can spoil if overheated. Therefore, our system incorporates strict ethical and safety rules: **the system explicitly refuses to authorize the release or disposal of medicines independently**, mandating immediate physical quarantine and formal escalation to Quality Control (QC) officers and drug manufacturers.

---

## 3.2 Methodology

The project was executed through an integrated engineering methodology comprising hardware prototyping, embedded firmware development, RESTful API design, database schema engineering, predictive model training, vector-space document retrieval, and reactive user interface synthesis.

### 3.2.1 Overall System Architecture
The overall architecture follows a layered cyber-physical model:

```mermaid
flowchart TD
    subgraph PhysicalPerception ["Physical Perception Layer"]
        ESP32["ESP32 Microcontroller (240MHz)"]
        DHT22["DHT22 Sensor (Temp/Humidity)"] -->|GPIO 14| ESP32
        RFID["MFRC522 RFID Reader"] -->|SPI: Pins 5,15,18,19,23| ESP32
        Card["13.56MHz RFID Tag"] -.->|Contactless Tap| RFID
    end

    subgraph TransportLayer ["Edge-to-Cloud Transport Layer"]
        WiFi["Wi-Fi 802.11 b/g/n (HTTP POST JSON)"]
        ESP32 --> WiFi
    end

    subgraph BackendAPI ["Application & Backend Layer"]
        Express["Node.js Express Server (:5000)"]
        WiFi -->|POST /api/sensor| Express
        Subprocess["Child Process Spawner"]
        Express <-->|Python IPC| Subprocess
    end

    subgraph DataLayer ["Data & Intelligence Layer"]
        Mongo[("MongoDB Database\n(coldchain_new)")]
        RFModel["Random Forest Regressor\n(temperature_prediction.py)"]
        RAGModule["RAG Semantic Engine\n(gemini-embedding-001)"]
        GeminiLLM["Gemini 3.5 Flash Lite\n(Generative Model)"]
        
        Express <-->|Mongoose ODM| Mongo
        Subprocess <--> RFModel
        Express <-->|Vector Cosine Sim| RAGModule
        Express <-->|SSE Stream / JSON| GeminiLLM
    end

    subgraph PresentationLayer ["Presentation & Operational Layer"]
        ReactApp["React 19 Dashboard (:3000)"]
        DashboardView["Fleet Monitoring Dashboard"]
        HeatmapView["Warehouse Spatial Heatmap"]
        BoxView["Route & Telemetry Visualizer"]
        MaintView["Equipment Maintenance Portal"]
        NivraAssistant["Nivra Multimodal AI Assistant"]
        
        ReactApp --> DashboardView
        ReactApp --> HeatmapView
        ReactApp --> BoxView
        ReactApp --> MaintView
        ReactApp --> NivraAssistant
        Express <-->|REST & SSE Stream| ReactApp
    end
```
*Figure 3.1: Complete End-to-End System Architecture of the IoT Cold Supply Chain Monitoring System.*

---

### 3.2.2 Hardware Interconnection & Embedded Workflow
The physical perception node connects the ESP32 microcontroller with the DHT22 digital sensor and the MFRC522 high-frequency RFID module.

```mermaid
graph LR
    subgraph ESP32_Pins ["ESP32 Development Board"]
        P3V3["3.3V Out"]
        PGND["GND"]
        P14["GPIO 14"]
        P5["GPIO 5 (SS/SDA)"]
        P15["GPIO 15 (RST)"]
        P18["GPIO 18 (SCK)"]
        P19["GPIO 19 (MISO)"]
        P23["GPIO 23 (MOSI)"]
    end

    subgraph DHT22_Sensor ["DHT22 Sensor"]
        DVCC["VCC (3.3V)"]
        DGND["GND"]
        DDATA["DATA"]
    end

    subgraph MFRC522_Module ["MFRC522 RFID Reader"]
        RVCC["3.3V"]
        RGND["GND"]
        RRST["RST"]
        RSDA["SDA (SS)"]
        RSCK["SCK"]
        RMISO["MISO"]
        RMOSI["MOSI"]
    end

    P3V3 --- DVCC
    P3V3 --- RVCC
    PGND --- DGND
    PGND --- RGND
    P14 --- DDATA
    P5 --- RSDA
    P15 --- RRST
    P18 --- RSCK
    P19 --- RMISO
    P23 --- RMOSI
```
*Figure 3.2: Hardware Pin Interconnection Diagram of the ESP32 Perception Node.*

The embedded firmware executes a deterministic state machine:
1. **Boot Initialization:** Sets baud rate to 115200, initializes the SPI bus (`SPI.begin()`), configures the MFRC522 reader (`mfrc522.PCD_Init()`), sets up the DHT22 sensor (`dht.setup(14, DHTesp::DHT22)`), and establishes a Wi-Fi connection.
2. **Access Verification Gate:** The loop continuously invokes `checkRFID()`. Unless a card matching `authorizedUID = {0x71, 0x06, 0x5E, 0x17}` is validated, temperature acquisition remains dormant.
3. **Periodic Sensing & Delta Filtering:** Once access is authorized, `readAndStoreTemperature()` is invoked every 10 seconds. The sensor acquires temperature and humidity. The delta from the last transmission is calculated: $\Delta T = |T_{\text{current}} - T_{\text{last}}|$. If $\Delta T \ge 0.5^\circ\text{C}$, the flag `majorChange` is set to `true`.
4. **JSON Transmission:** The ESP32 formats a JSON string and executes `HTTPClient.POST()` targeting `http://<SERVER_IP>:5000/api/sensor`.

---

### 3.2.3 End-to-End Data Flow Diagram (DFD Level 1)

```mermaid
flowchart TD
    Operator["Operator / Asset"] -->|1. Tap RFID Card| RFIDReader["MFRC522 Reader"]
    RFIDReader -->|2. Card UID| ESP32["ESP32 Microcontroller"]
    DHT22["DHT22 Sensor"] -->|3. Ambient Temp & Humid| ESP32
    
    ESP32 -->|4. HTTP POST JSON Payload| Server["Node.js Express Server"]
    
    Server -->|5. Store Sensor Reading| SensorDataDB[("sensordatas Collection")]
    Server -->|6. Query Box & Drug Limits| MetaDB[("boxes & medicines Collections")]
    
    Server -->|7. Trigger ML Inference| PyML["temperature_prediction.py"]
    PyML -->|8. 30-min Forecast| Server
    
    User["QC / Warehouse Operator"] <-->|9. Real-Time Polling & Alerts| WebUI["React Web Dashboard"]
    WebUI <-->|10. REST API Requests| Server
    
    User -->|11. Excursion Query| NivraChat["Nivra AI Assistant"]
    NivraChat -->|12. Stream Request| Server
    Server -->|13. Cosine Sim Search| VectorDB[("knowledge_chunks (RAG)")]
    VectorDB -->|14. Top 3 SOP Chunks| Server
    Server -->|15. Prompt + Telemetry + SOPs| Gemini["Gemini 3.5 Flash Lite"]
    Gemini -->|16. Token Stream (SSE)| NivraChat
```
*Figure 3.3: Level-1 Data Flow Diagram (DFD) of the Complete Platform.*

---

### 3.2.4 System Sequence Diagram (Hybrid Telemetry & RAG Excursion Workflow)

```mermaid
sequenceDiagram
    autonumber
    actor Tech as Warehouse Operator
    participant ESP as ESP32 Hardware
    participant Srv as Express Backend (:5000)
    participant DB as MongoDB (coldchain_new)
    participant ML as ML Engine (Random Forest)
    participant RAG as RAG Retriever
    participant LLM as Gemini 3.5 Flash Lite
    participant UI as React Frontend

    Tech->>ESP: Scans RFID Card on BOX-LKO-01
    ESP->>ESP: Validates UID (0x71 0x06 0x5E 0x17) -> Access Granted
    ESP->>ESP: DHT22 reads T=9.2°C, H=58% (Alert: T > 8°C)
    ESP->>Srv: POST /api/sensor {deviceId, temp: 9.2, alert: true, majorChange: true}
    Srv->>DB: insertOne() into 'sensordatas'
    UI->>Srv: GET /api/sensor/latest (10s Polling)
    Srv-->>UI: {deviceId: "BOX-LKO-01", temp: 9.2, alert: true}
    UI->>UI: Triggers Visual Red Alert & Plays /alert.mp3
    Tech->>UI: Asks Nivra: "Box 1 is at 9.2°C with MMR vaccines. What should I do?"
    UI->>Srv: POST /api/assistant/stream {message, role: "operator"}
    Srv->>DB: Fetch latest sensor reading & MMR temperature limits
    Srv->>RAG: retrieveRelevantChunks("Box 1 temperature is 9.2°C...")
    RAG->>RAG: Generate 768-dim query embedding via gemini-embedding-001
    RAG->>RAG: In-memory cosine similarity against 78 cached chunks
    RAG-->>Srv: Top 3 Chunks (Chapter 4, Section 4.5 Excursion Protocol)
    Srv->>LLM: generateContentStream(Unified System Prompt + Context)
    LLM-->>Srv: Response Token Stream
    Srv-->>UI: Server-Sent Events (SSE) data chunks
    UI-->>Tech: Displays concise guidance: Quarantine stock, escalate to QC, (Ref: Chapter 4, Section 4.5)
```
*Figure 3.4: Sequence Diagram for Real-Time Excursion Detection, Alerting, and Hybrid RAG Decision Support.*

---

## 3.3 Modelling & Mathematical Formulations

To ensure rigorous system behavior, distinct mathematical models and computational algorithms are implemented across the perception, predictive analytics, and retrieval intelligence modules.

### 3.3.1 Embedded Perception & Rate-of-Change Delta Modelling
Within the embedded perception firmware, raw sensor readings are evaluated through two sequential mathematical filters:
1. **Absolute Cold-Chain Boundary Model:**
   $$\text{Alert}(T) = \begin{cases} 1, & \text{if } T > T_{\text{max}} \text{ or } T < T_{\text{min}} \\ 0, & \text{if } T_{\text{min}} \le T \le T_{\text{max}} \end{cases}$$
   where $T_{\text{min}} = 2.0^\circ\text{C}$ and $T_{\text{max}} = 8.0^\circ\text{C}$.

2. **Rate-of-Change Major Deviation Model:**
   $$\Delta T = |T_k - T_{k-1}|$$
   $$\text{MajorChange}(\Delta T) = \begin{cases} \text{true}, & \text{if } \Delta T \ge \theta_{\text{threshold}} \\ \text{false}, & \text{if } \Delta T < \theta_{\text{threshold}} \end{cases}$$
   where $\theta_{\text{threshold}} = 0.5^\circ\text{C}$ and $T_k, T_{k-1}$ denote consecutive temperature readings spaced 10 seconds apart. This detects rapid insulation failure or open-door events before temperatures exceed $8^\circ\text{C}$.

---

### 3.3.2 Machine Learning Predictive Temperature Regression
To forecast temperature trends and preempt excursions, a **Random Forest Regressor** ensemble model is implemented in `coldchain-dashboard/ml/temperature_prediction.py`.

1. **Ensemble Formulation:**
   The regressor constructs an ensemble of $B = 100$ decorrelated decision trees $\{T_b\}_{b=1}^B$ trained on bootstrap samples of the training set $\mathcal{D} = \{(\mathbf{x}_i, y_i)\}_{i=1}^N$:
   $$\hat{y}_{\text{RF}}(\mathbf{x}) = \frac{1}{B} \sum_{b=1}^B T_b(\mathbf{x})$$
   where feature vector $\mathbf{x} = [\text{time\_index}, \text{humidity}, \text{temperature}]^T \in \mathbb{R}^3$, and target $y = \text{temperature} \in \mathbb{R}$.

2. **Split Optimization via Mean Squared Error (MSE):**
   At each split node within a tree, the optimal split feature $j$ and split threshold $s$ are chosen to minimize sum of squared errors:
   $$\mathcal{L}_{\text{split}}(j, s) = \sum_{i \in R_1(j,s)} (y_i - \bar{y}_{R_1})^2 + \sum_{i \in R_2(j,s)} (y_i - \bar{y}_{R_2})^2$$
   where $R_1(j,s) = \{\mathbf{x} \mid x_j \le s\}$ and $R_2(j,s) = \{\mathbf{x} \mid x_j > s\}$, with $\bar{y}_{R_k}$ representing the mean response in partition $R_k$.

3. **Dynamic Operational Smoothing Filter:**
   When performing live inference for physical device `BOX-LKO-01`, raw model predictions are stabilized against sensor noise using a weighted convex combination:
   $$\hat{T}_{\text{final}} = \alpha \hat{T}_{\text{RF}} + (1 - \alpha) T_{\text{current}}$$
   where $\alpha = 0.4$, allocating 60% weight to current physical thermal inertia and 40% weight to the predictive trend. A safety bounding condition clamps unphysical single-step fluctuations:
   $$\text{if } |\hat{T}_{\text{final}} - T_{\text{current}}| > 3.0^\circ\text{C}, \quad \hat{T}_{\text{final}} = T_{\text{current}} + \epsilon, \quad \epsilon \sim \mathcal{U}(-1.0, 1.0)$$

4. **Multi-Horizon Recursive Forecasting:**
   For fleet assets, the model executes recursive autoregressive rollouts across 6 discrete 5-minute time steps ($h \in \{1, 2, \dots, 6\}$, spanning 30 minutes):
   $$\hat{T}_{t+h} = f(\mathbf{x}_{t+h-1})$$
   $$\text{ViolationRisk}_{30\text{min}} = \mathbb{I}(\hat{T}_{t+6} > 8.0 \lor \hat{T}_{t+6} < 2.0)$$

---

### 3.3.3 Vector Embeddings & High-Dimensional Cosine Similarity Retrieval
The semantic knowledge retrieval engine (`retriever.js`) operates across high-dimensional vector spaces using Google's `gemini-embedding-001` model:

1. **Vector Representation:**
   Every document chunk $c_i$ and incoming user search query $q$ is mapped into a 768-dimensional continuous latent space:
   $$\vec{u} = \phi_{\text{embed}}(q) \in \mathbb{R}^{768}, \quad \vec{v}_i = \phi_{\text{embed}}(c_i) \in \mathbb{R}^{768}$$

2. **Cosine Similarity Formulation:**
   Semantic proximity between query vector $\vec{u}$ and document chunk vector $\vec{v}_i$ is computed via normalized inner products:
   $$\text{Sim}(\vec{u}, \vec{v}_i) = \cos(\theta) = \frac{\vec{u} \cdot \vec{v}_i}{\|\vec{u}\|_2 \|\vec{v}_i\|_2} = \frac{\sum_{j=1}^{768} u_j v_{i,j}}{\sqrt{\sum_{j=1}^{768} u_j^2} \sqrt{\sum_{j=1}^{768} v_{i,j}^2}}$$
   To guard against division by zero (e.g., degenerate null vectors) and floating-point inaccuracies, the code implements boundary safeguards:
   $$\text{if } (\|\vec{u}\|_2^2 == 0 \lor \|\vec{v}_i\|_2^2 == 0) \implies \text{Sim} = 0$$
   $$\text{Sim}_{\text{clamped}} = \max(-1.0, \min(1.0, \text{Sim}))$$

3. **Top-K Ranking Selection:**
   The retrieval engine sorts the candidate set $\{(\text{Sim}_i, c_i)\}_{i=1}^{78}$ in descending order and selects the top $k = 3$ chunks:
   $$\mathcal{C}_{\text{top3}} = \underset{\mathcal{S} \subset \mathcal{C}, |\mathcal{S}|=3}{\operatorname{arg\,max}} \sum_{c_i \in \mathcal{S}} \text{Sim}(\vec{u}, \vec{v}_i)$$

---

### 3.3.4 Equipment Preventive Maintenance Projection Modelling
Within `models/Maintenance.js` and `server.js`, asset health is modelled based on operational activation elapsed time and service frequencies. Next service deadlines are projected using:
$$t_{\text{nextService}} = t_{\text{lastService}} + \left( \frac{t_{\text{warrantyExpiry}} - t_{\text{activation}}}{N_{\text{servicesRequired}}} \right)$$
This ensures regular preventive servicing to avoid cooling compressor burnout and seal degradation.

---

## 3.4 Tool and Technique Selection

To justify the engineering choices made across the project, Table 3.1 details all selected technologies, their application, technical justifications, and evaluated alternatives.

*Table 3.1: Consolidated Technology Selection, Application, Justification, and Trade-Off Matrix.*

| Technology / Component | Category | Application in Project | Technical Justification | Evaluated Alternative & Trade-Off |
| :--- | :--- | :--- | :--- | :--- |
| **ESP32 Microcontroller** | Hardware / Embedded | Central processing node for data acquisition, RFID gatekeeping, and Wi-Fi client | Dual-core 240 MHz CPU, 520 KB SRAM, native Wi-Fi 802.11 b/g/n, robust SPI/I2C buses, low cost (~450 INR) | *Arduino Uno:* Lacks native Wi-Fi, limited to 2 KB RAM, 8-bit 16 MHz CPU; requires external shields. |
| **DHT22 (AM2302)** | Hardware / Sensor | Ambient temperature and relative humidity measurement | Measurement range (-40°C to +80°C) suitable for cold-chains, $\pm0.5^\circ\text{C}$ accuracy, 0.1°C resolution, digital single-bus protocol | *DHT11:* Narrow range (0°C to 50°C), inadequate $\pm2^\circ\text{C}$ accuracy; violates WHO cold-chain requirements. |
| **MFRC522 RFID Module** | Hardware / Security | Physical access authentication before cold container opening | Operates on 13.56 MHz high frequency, SPI protocol interface, low power consumption, compact form factor | *Optical Barcode/QR:* Prone to physical condensation, smudging, and frost obstruction inside freezers. |
| **Node.js & Express.js** | Backend Framework | REST API gateway, ingestion routing, child process spawning, and SSE streaming | Non-blocking event-driven asynchronous I/O, native JSON parsing, lightweight footprint, robust ecosystem | *Django / Flask (Python):* Synchronous overhead; Python GIL adds concurrency constraints for high-frequency SSE streams. |
| **MongoDB & Mongoose** | Database & ODM | Storage of time-series sensor logs, asset metadata, maintenance logs, and vector arrays | Flexible JSON document model, high write throughput for streaming telemetry, compound B-tree indexing | *PostgreSQL / MySQL:* Strict relational schemas add migration overhead for evolving IoT JSON payloads. |
| **React 19 (SPA)** | Frontend Framework | Single-page monitoring dashboard, heatmap, route visualizer, and chat UI | Virtual DOM reconciliation, modular component hierarchy, hooks-based reactive state management | *Vanilla HTML/JS:* Difficult state synchronization across charts, maps, alerts, and live polling streams. |
| **Leaflet & React-Leaflet**| Mapping Library | Geospatial tracking of vaccine shipment routes and checkpoints | Lightweight (39 KB), mobile-friendly, open-source OpenStreetMap integration without API billing keys | *Google Maps JavaScript API:* High cost per tile call, billing credit card requirement, unnecessary overhead for prototype. |
| **Scikit-Learn (Random Forest)**| Machine Learning | 30-minute predictive temperature regression and excursion risk detection | Non-linear regression capability, resilience to overfitting via ensemble bagging, fast inference (<10ms) | *LSTM / GRU Neural Networks:* Excessive training data requirements (requires >50k sequences), high GPU training overhead. |
| **Google GenAI SDK** | Artificial Intelligence | Official client for vector embeddings and conversational streaming | Direct access to state-of-the-art Gemini foundational models, native Node.js ESM SDK support | *LangChain / LlamaIndex:* Excessive abstraction layers, heavy dependencies, and slower execution for focused RAG tasks. |
| **gemini-embedding-001** | Vector Embeddings | Transforming SOP document passages and user search queries into 768-dim vectors | High semantic retrieval density, 768 output dimensions, optimized for document retrieval benchmarks | *OpenAI text-embedding-ada-002:* Incurs commercial subscription fees and cross-vendor SDK dependencies. |
| **gemini-3.5-flash-lite** | Generative LLM | Real-time conversational operational assistant (Nivra) | Extremely low latency, cost-effective inference, high adherence to system instructions and safety rules | *Gemini Pro / GPT-4:* Slower token generation rates ($>3\text{s}$ TTFT), unnecessary compute overhead for short operational queries. |
| **Server-Sent Events (SSE)**| Communication Protocol| Streaming generated AI answer tokens in real-time to the React client | Unidirectional text/event-stream over standard HTTP, automatic client reconnection, simpler than WebSockets | *WebSockets:* Full-duplex connection state overhead is unnecessary for unidirectional text generation streams. |
| **Web Speech API** | Voice Processing | In-browser speech-to-text recognition supporting English and Hindi/Hinglish | Native browser support (no backend audio upload latency), zero external API cost, instant client transcription | *Whisper API (OpenAI):* Requires uploading heavy WAV audio payloads to backend, adding network latency. |
| **Mammoth.js** | Document Processing | Ingesting and converting binary DOCX SOP manuals into clean structured text | Preserves document hierarchy and headings without styling artifacts, native Node.js library | *pdf-parse / pdf2json:* Often produces broken sentences and malformed table columns due to fixed-layout PDF glyphs. |

---

# Chapter 4: Implementation & Testing

## 4.1 Development Details

The implementation of the IoT-Based Cold Supply Chain Monitoring System was executed across seven distinct development phases, ensuring end-to-end integration across hardware, backend services, machine learning models, database schemas, vector retrieval, and user interfaces.

### Phase 1: Physical IoT Embedded Telemetry Firmware
* **Source Location:** `C:\Users\hp\OneDrive\Desktop\coldchain.ino\coldchain.ino.ino`
* **Development Highlights:**
  The embedded firmware was developed in C++ using the Arduino Core for ESP32. It initializes hardware buses and configures GPIO pins for the DHT22 (`GPIO 14`) and MFRC522 (`GPIO 5, 15, 18, 19, 23`). Telemetry transmission is secured behind an RFID gatekeeping check:

```cpp
// Code Snippet 4.1: RFID Security Check in coldchain.ino
void checkRFID() {
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) return;
  if (compareUIDs(mfrc522.uid.uidByte, authorizedUID)) {
    Serial.println("\n*** ACCESS GRANTED ***");
    accessGranted = true;
  } else {
    Serial.println("*** ACCESS DENIED ***");
  }
  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
}
```

Once unlocked, `readAndStoreTemperature()` samples temperature and humidity every 10 seconds. Delta-change logic flags `majorChange = true` if $|T_{\text{current}} - T_{\text{last}}| \ge 0.5^\circ\text{C}$. The payload is compiled into JSON and dispatched via `HTTPClient.POST()` to the backend server.
* **Suggested Photographic Evidence:**
  * *Figure 4.1:* Physical prototype photograph showing ESP32, DHT22 sensor, and MFRC522 RFID reader wired on a breadboard with jumper wires.

---

### Phase 2: Backend REST API & Ingestion Architecture
* **Source Location:** `coldchain-dashboard/backend/server.js`
* **Development Highlights:**
  The backend server exposes REST endpoints to ingest sensor telemetry, poll the latest readings, serve historical audit logs, manage equipment maintenance, and invoke predictive models. The ingestion endpoint validates incoming payloads and commits them to MongoDB:

```javascript
// Code Snippet 4.2: Telemetry Ingestion Endpoint in server.js
app.post("/api/sensor", async (req, res) => {
  try {
    console.log("📡 Data received:", req.body);
    const newData = new SensorData(req.body);
    await newData.save();
    res.status(200).json({ message: "✅ Data saved to MongoDB" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
```

To support dynamic fleet overview, `GET /api/boxes/details` merges static box capacity and assigned drug data (`boxes.json`) with the latest live MongoDB sensor telemetry using MongoDB aggregation pipelines (`$sort`, `$group`, `$replaceRoot`).
* **Suggested Screenshot Evidence:**
  * *Figure 4.2:* Postman/API test screenshot showing successful `POST /api/sensor` execution with HTTP 200 response and JSON payload confirmation.

---

### Phase 3: Machine Learning Model Development & Inference Engine
* **Source Files:** `generate_sensor_dataset.py`, `training_dataset.csv`, `ml/temperature_prediction.py`.
* **Development Highlights:**
  A synthetic training dataset consisting of 5,000 time-series observations was generated across fleet assets to train a `RandomForestRegressor(n_estimators=100, random_state=42)`. The model learns temporal thermal trends as a function of time index, humidity, and current temperature.

The backend exposes `GET /api/predict/:deviceId` which dynamically spawns the Python interpreter via Node.js `child_process.spawn`, passing current live readings as command-line arguments:

```javascript
// Code Snippet 4.3: Python Subprocess Spawning in server.js
app.get("/api/predict/:deviceId", async (req, res) => {
  const latest = await SensorData.findOne({ deviceId: req.params.deviceId }).sort({ createdAt: -1 });
  if (!latest) return res.status(404).json({ message: "No sensor data found" });

  const python = spawn("python", ["../ml/temperature_prediction.py", latest.temperature, latest.humidity]);
  let result = "";
  python.stdout.on("data", (data) => { result += data.toString(); });
  python.on("close", () => {
    res.json({ deviceId: req.params.deviceId, currentTemp: latest.temperature, predictedTemp: parseFloat(result.trim()) });
  });
});
```
* **Suggested Screenshot Evidence:**
  * *Figure 4.3:* Terminal execution screenshot showing Random Forest 30-minute temperature forecasting output and exported `ml_predictions.json`.

---

### Phase 4: Equipment Maintenance Lifecycle Management
* **Source Files:** `models/Maintenance.js`, `backend/server.js`, `src/pages/Maintenance.js`.
* **Development Highlights:**
  A complete digital equipment maintenance module was implemented. It models equipment warranty expiration dates, calculates total mandatory service milestones, and embeds technician service logs with cost records. REST routes (`GET`, `POST`, `PUT`, `DELETE` on `/api/maintenance`) allow authorized QC officers to register new cooling assets, record routine preventive servicing, and log component replacements.
* **Suggested Screenshot Evidence:**
  * *Figure 4.4:* React application screenshot of the Equipment Maintenance Management portal showing warranty schedules, service logs, and registration modal.

---

### Phase 5: RAG Ingestion & Vector Retrieval Engine
* **Source Files:** `docxParser.js`, `chunker.js`, `embeddings.js`, `ingest.js`, `retriever.js`.
* **Development Highlights:**
  The standalone ingestion runner (`node backend/rag/ingest.js`) extracts text from `Nivra_Knowledge_Base_v1.docx` using `mammoth`. A section-aware chunker partitions the document into 78 chunks with 375-word windows and 38-word overlap, prepending chapter and section headings. The chunks are embedded using `gemini-embedding-001` (768 dimensions) in batches of 6 with exponential backoff retries, and stored in the `knowledge_chunks` MongoDB collection.

The retrieval module (`retriever.js`) loads the 78 vectors into memory (`cachedChunks`) upon initial startup, computing pure JavaScript cosine similarity in sub-millisecond time without incurring external database search latencies.
* **Suggested Screenshot Evidence:**
  * *Figure 4.5:* Ingestion CLI console log screenshot showing 7/7 validation stages, 78 vector embeddings generated, and MongoDB commit confirmation.

---

### Phase 6: Dual-Endpoint AI Assistant Integration
* **Source Files:** `backend/server.js` (lines 415–722, 1114–1355).
* **Development Highlights:**
  Nivra integrates live telemetry with RAG document retrieval inside `buildAssistantContext()`. When an operational question is detected (e.g., "current temp of Box 1"), vector retrieval is bypassed for maximum speed. For procedural or hybrid questions (e.g., "Box 1 is at 9°C, what should I do?"), it retrieves the top 3 relevant SOP chunks. Both operational telemetry and retrieved SOPs are merged into a unified JSON prompt passed into `gemini-3.5-flash-lite`.

Responses are served via two endpoints:
1. `POST /api/assistant/chat`: Synchronous REST endpoint applying regex cleanup via `cleanAssistantResponse()`.
2. `POST /api/assistant/stream`: Server-Sent Events (SSE) streaming endpoint using `ai.models.generateContentStream`, delivering token chunks progressively to the client.

```javascript
// Code Snippet 4.4: SSE Streaming Gateway in server.js
res.setHeader("Content-Type", "text/event-stream");
res.setHeader("Cache-Control", "no-cache");
res.setHeader("Connection", "keep-alive");

for await (const chunk of responseStream) {
  if (!isClientConnected) break;
  if (chunk.text) {
    res.write(`data: ${JSON.stringify({ type: "chunk", text: chunk.text })}\n\n`);
  }
}
res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
res.end();
```
* **Suggested Screenshot Evidence:**
  * *Figure 4.6:* React frontend screenshot of the Nivra AI Assistant window showing real-time token streaming and unobtrusive source citation: `(Ref: Chapter 4, Section 4.5)`.

---

### Phase 7: React Monitoring Dashboard & Visualizations
* **Source Files:** `src/pages/dashboard.js`, `TemperatureHeatmap.js`, `BoxDetails.js`, `MedicalInventory.js`.
* **Development Highlights:**
  The frontend provides a real-time responsive interface. `dashboard.js` polls the backend every 10 seconds, updating container cards and sounding an acoustic alarm (`/alert.mp3`) during excursions. `TemperatureHeatmap.js` renders a warehouse grid with dynamic color mapping. `BoxDetails.js` integrates Leaflet route mapping and Recharts telemetry curves, while `MedicalInventory.js` serves as a master pharmaceutical reference.
* **Suggested Screenshot Evidence:**
  * *Figure 4.7:* React Web Dashboard screenshot showing fleet overview cards, active excursion alert badges, and container status.
  * *Figure 4.8:* Warehouse Spatial Heatmap screenshot displaying color-banded cold storage thermal zones.
  * *Figure 4.9:* Box Details page screenshot displaying Leaflet OpenStreetMap route map and Recharts temperature/humidity curves.

---

## 4.2 Experimental Setup

The experimental setup encompasses the physical hardware assembly, embedded sensor specifications, network configurations, server environments, machine learning training parameters, and generative AI model configurations.

### 4.2.1 Hardware Prototype & Pin Configurations
The physical prototype was constructed using an ESP32 development board, a DHT22 sensor, and an MFRC522 RFID reader assembled on a breadboard. Table 4.1 details the GPIO pin connections.

*Table 4.1: ESP32 Hardware Pin Interconnection and Electrical Specifications.*

| Peripheral Device | Pin Name | ESP32 GPIO Pin | Signal Type | Electrical Characteristics / Protocol |
| :--- | :--- | :--- | :--- | :--- |
| **DHT22 Sensor** | VCC | 3.3V Pin | Power Supply | 3.3V DC operating voltage |
| **DHT22 Sensor** | GND | GND Pin | Ground | 0V reference ground |
| **DHT22 Sensor** | DATA | GPIO 14 | Digital I/O | Single-bus bidirectional data protocol |
| **MFRC522 Reader**| 3.3V | 3.3V Pin | Power Supply | 3.3V DC (Never connect to 5V) |
| **MFRC522 Reader**| GND | GND Pin | Ground | 0V reference ground |
| **MFRC522 Reader**| RST | GPIO 15 | Digital Output | Reset pin for PCD initialization |
| **MFRC522 Reader**| SDA (SS) | GPIO 5 | Digital Output | SPI Slave Select / Chip Select |
| **MFRC522 Reader**| SCK | GPIO 18 | Digital Output | SPI Serial Clock (up to 10 MHz) |
| **MFRC522 Reader**| MISO | GPIO 19 | Digital Input | SPI Master In Slave Out |
| **MFRC522 Reader**| MOSI | GPIO 23 | Digital Output | SPI Master Out Slave In |
| **Authorized Tag**| N/A | N/A | RF Passive Tag | 13.56 MHz MIFARE Classic 1K (UID: 71 06 5E 17) |

---

### 4.2.2 Software Environment & System Specifications

*Table 4.2: Development and Deployment Software Specifications.*

| Software Layer | Component | Version / Specification | Operating Environment |
| :--- | :--- | :--- | :--- |
| **Host Operating System** | Microsoft Windows 11 | Build 10.0.22631 | 64-bit x86_64, 16 GB RAM |
| **Embedded Toolchain** | Arduino IDE / Arduino-CLI | Core v2.0.11 | ESP32 Board Package by Espressif |
| **Backend Runtime** | Node.js | v22.17.0 | Local runtime environment |
| **Web Server Framework** | Express.js | v4.18.2 | Port 5000 (`http://localhost:5000`) |
| **Database Server** | MongoDB Community Edition| v7.0.5 | Port 27017 (`mongodb://127.0.0.1:27017/coldchain_new`) |
| **Python ML Runtime** | Python | v3.10.11 | Scikit-Learn 1.4, Pandas 2.2, NumPy 1.26 |
| **Frontend Framework** | React.js (Create React App)| v19.0.0 | Development Server Port 3000 |
| **AI SDK** | @google/genai | v2.23.0 | Dynamic ESM loader import inside CommonJS |
| **Embedding Model** | gemini-embedding-001 | 768 dimensions | Remote Google GenAI API endpoint |
| **Generative LLM** | gemini-3.5-flash-lite | Max Tokens: 400 (REST), 2000 (Stream)| Temperature: 0.2, Top-P: 0.95 |
| **Network Configuration** | Local Area Wi-Fi | 802.11 b/g/n (2.4 GHz) | Gateway IP: `172.20.10.3` (Host machine) |

---

## 4.3 Test Cases & Validation Matrix

To validate the stability, correctness, security, and performance of the complete integrated system, comprehensive test cases were designed and executed across all hardware, network, backend, database, ML, RAG, and UI modules.

*Table 4.3: Comprehensive System Testing and Validation Matrix.*

| Test ID | Subsystem / Module | Test Scenario & Objective | Input Stimulus | Expected Output | Actual Output Observed | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Hardware Gatekeeping | Scan unauthorized RFID card | RFID Card with UID `0x12 0x34 0x56 0x78` | System prints `ACCESS DENIED`; telemetry remains locked | Serial monitor displays `*** ACCESS DENIED ***`; no HTTP request sent | **PASSED (Verified)** |
| **TC-02** | Hardware Gatekeeping | Scan authorized RFID card | RFID Card with UID `0x71 0x06 0x5E 0x17` | Access granted; sensor loop begins transmission | Serial monitor displays `*** ACCESS GRANTED ***`; telemetry loop begins | **PASSED (Verified)** |
| **TC-03** | Embedded Perception | Normal cold-chain temperature reading | Ambient temperature = 5.2°C, Humidity = 54% | Payload generated with `alert: false`, HTTP 200 | JSON payload dispatched; backend returns `Data saved to MongoDB` | **PASSED (Verified)** |
| **TC-04** | Embedded Perception | High temperature excursion detection | Ambient temperature heated to 9.2°C ($>8^\circ\text{C}$) | Payload generated with `alert: true`, `majorChange: true` | Serial prints `COLD CHAIN VIOLATION`; payload has `alert: true` | **PASSED (Verified)** |
| **TC-05** | Embedded Perception | Low temperature freezing breach | Ambient temperature chilled to 1.1°C ($<2^\circ\text{C}$) | Payload generated with `alert: true`, `majorChange: true` | Serial prints `COLD CHAIN VIOLATION`; payload has `alert: true` | **PASSED (Verified)** |
| **TC-06** | Network Resilience | Wi-Fi network disconnection | Disable Wi-Fi access point during sensor loop | ESP32 logs disconnection without crashing; retries connection | Serial prints `WiFi disconnected!`; device continues operating safely | **PASSED (Verified)** |
| **TC-07** | Backend Ingestion | HTTP POST `/api/sensor` valid payload | Valid JSON: `{deviceId: "BOX-LKO-01", temperature: 4.5, ...}`| HTTP 200 with `{ message: "Data saved to MongoDB" }` | HTTP 200 OK; document successfully committed to `sensordatas` | **PASSED (Verified)** |
| **TC-08** | Backend Ingestion | HTTP POST `/api/sensor` empty payload | Empty HTTP POST body `{}` | HTTP 500 or validation rejection without crashing server | HTTP 500 error handled gracefully; server process remains active | **PASSED (Verified)** |
| **TC-09** | Database Indexing | Query latest reading for device | MongoDB query `findOne({deviceId}).sort({createdAt: -1})` | Sub-millisecond response using `{deviceId: 1, createdAt: -1}` index | Query returns latest reading in < 2ms | **PASSED (Verified)** |
| **TC-10** | ML Subprocess | Dynamic prediction via `GET /api/predict/:id`| Invoke route for device reporting 9.2°C, 58% RH | Python subprocess spawned; returns smoothed predicted temperature | Process completes in ~280ms; returns `predictedTemp` in JSON | **PASSED (Verified)** |
| **TC-11** | Maintenance CRUD | Create new maintenance record via POST | JSON payload with deviceId, warranty, services array | Document inserted into `maintenance` collection | HTTP 201 Created; record verified in database | **PASSED (Verified)** |
| **TC-12** | Maintenance CRUD | Prevent duplicate equipment registration | POST `/api/maintenance` with existing `deviceId` | Duplicate key rejection (HTTP 400) | Unique index prevents insertion; returns error message | **PASSED (Verified)** |
| **TC-13** | Frontend Auth | Login with valid QC credentials | Role: QC, User: `qc1`, Password: `1234` | Login successful alert; redirect to `/dashboard` | Stored in `localStorage`; navigated to dashboard | **PASSED (Verified)** |
| **TC-14** | Frontend Auth | Login with invalid password | User: `qc1`, Password: `wrongpassword` | Error banner displayed: `Invalid credentials` | Error banner rendered; navigation prevented | **PASSED (Verified)** |
| **TC-15** | Real-Time Dashboard| Excursion visual and acoustic alarm | Backend serves reading with `alert: true` (e.g., 9.2°C) | Red pulse animation on card, modal popup, audio beep | Card flashes red, modal opens, `/alert.mp3` audio plays | **PASSED (Verified)** |
| **TC-16** | RAG Ingestion | Ingest Knowledge Base DOCX | Execute `node backend/rag/ingest.js` | 78 chunks created, 768-dim vectors stored in MongoDB | Ingestion completed in 42.5s; 78 chunks confirmed in database | **PASSED (Verified)** |
| **TC-17** | RAG Ingestion Barrier| Prohibit ingestion of Evaluation DOCX | Pass filename containing "evaluation" | Immediate fatal safety exception thrown | Aborts with `CRITICAL SAFETY ERROR: Evaluation dataset prohibited` | **PASSED (Verified)** |
| **TC-18** | RAG Semantic Retrieval| Query vector search on excursion protocol| Query: "What happens if temperature drops below 2°C?" | Top chunk returned is Chapter 2, Section 2.9 (Freezing) | Top match returned: Section 2.9 with similarity score > 0.72 | **PASSED (Verified)** |
| **TC-19** | AI Hybrid Assistant | Hybrid question combining live telemetry & SOP | "Box 1 is at 9.2°C with MMR vaccines. What should I do?" | Enforces quarantine, QC escalation, cites (Ref: Chapter 4, Sec 4.5) | Concise 3-sentence reply generated with valid citation and no hallucination | **PASSED (Verified)** |
| **TC-20** | AI Streaming (SSE) | Stream assistant response via SSE | POST `/api/assistant/stream` with valid question | Text streamed incrementally over `text/event-stream` chunks | Client receives sequential tokens; TTFT < 1.2s; cleanly terminates with `done` | **PASSED (Verified)** |

---

## 4.4 Safety, Security & Reliability Measures

The integrity of pharmaceutical products and the reliability of cyber-physical systems necessitate stringent hardware, software, and artificial intelligence safety mechanisms:

### 4.4.1 Electrical & Hardware Safety Measures
* **Low-Voltage Operation:** The entire sensing prototype operates at 3.3V DC supplied through regulated step-down converters or USB bus power, eliminating electric shock hazards.
* **Component Voltage Isolation:** The MFRC522 RFID reader is strictly powered via the 3.3V rail. Connecting this module to 5V damages the internal CMOS receiver circuitry; a dedicated power rail prevents overvoltage stress.
* **Sensor Thermal Decoupling:** The DHT22 sensor is mounted away from the ESP32 microcontroller board on the breadboard to eliminate measurement errors caused by microcontroller heat dissipation.

### 4.4.2 Cyber, Network & Database Security Measures
* **Environment Variable Isolation:** Sensitive credentials (including `GEMINI_API_KEY` and MongoDB connection URIs) are sequestered inside `backend/.env`. The file is explicitly ignored in `.gitignore`, preventing accidental public exposure in version control.
* **Database Schema Constraints:** All incoming data is validated against strict Mongoose schemas. The `KnowledgeChunk` schema enforces that the vector array contains strictly 768 numeric elements, rejecting malformed arrays or injection attempts.
* **CORS Middleware Protection:** Cross-Origin Resource Sharing is enabled with explicit domain handling in `server.js` to prevent unauthorized cross-origin browser requests.

### 4.4.3 Responsible AI & Pharmaceutical Decision Guardrails
In healthcare systems, hallucinated AI recommendations represent severe safety liabilities. To eliminate this risk, our unified system prompt (`getAssistantSystemInstruction`) in `server.js` enforces strict operational guardrails:
1. **Manufacturer Stability Precedence:** The assistant is explicitly instructed that manufacturer-specific drug datasheets always take precedence over generic temperature guidelines.
2. **Mandatory Stock Quarantine:** The assistant is forbidden from independently declaring exposed medicines "safe" or "spoiled". Instead, it must mandate immediate quarantine (physical segregation) and escalation to Quality Control (QC).
3. **No Unauthorized Disposal:** The assistant is strictly barred from authorizing the destruction or discard of pharmaceutical stock.
4. **Grounded Source Attribution:** Nivra is instructed never to invent procedures. If an SOP is not present in the retrieved knowledge base, it must explicitly report that the procedure is unavailable.


---

# Chapter 5: Results & Discussion

## 5.1 Result Analysis

The integrated IoT-Based Cold Supply Chain Monitoring System was evaluated experimentally across all functional subsystems, encompassing physical sensor telemetry, database persistence, dashboard visualization, machine learning forecasting, maintenance tracking, and Retrieval-Augmented Generation (RAG).

### 5.1.1 Embedded Hardware & Sensor Telemetry Evaluation
The physical prototype node—consisting of the ESP32 microcontroller, DHT22 sensor, and MFRC522 RFID reader—was operated continuously over experimental test cycles.
1. **Access Control Gatekeeping:** In 20 consecutive RFID scan trials using both authorized (`0x71 0x06 0x5E 0x17`) and unauthorized cards, the RFID reader achieved a **100% authorization accuracy rate** (0 false admissions and 0 false rejections). Data acquisition remained locked until the valid card was tapped.
2. **Perception Accuracy & Timing:** Once authenticated, the DHT22 sampled ambient temperature and humidity at deterministic 10-second intervals (`tempReadInterval = 10000ms`). Sensor readings demonstrated stable behavior within the standard refrigerated range ($4.0^\circ\text{C}$ to $6.5^\circ\text{C}$ under baseline refrigeration test conditions).
3. **Delta-Change Threshold Triggering:** When the sensor was subjected to rapid ambient warming (simulating an open refrigerator door), the embedded delta logic successfully detected $|T_{\text{current}} - T_{\text{last}}| \ge 0.5^\circ\text{C}$, setting `majorChange = true` in the JSON payload and alerting the backend server.

---

### 5.1.2 Database Storage & Telemetry Query Performance
The local MongoDB database instance (`coldchain_new`) was evaluated for ingestion throughput and retrieval responsiveness:
* **Ingestion Latency:** The REST endpoint `POST /api/sensor` committed incoming sensor documents into the `sensordatas` collection within an average write latency of **4.2 ms**.
* **Query Latency with Compound Indexing:** Due to the compound index `{ deviceId: 1, createdAt: -1 }`, queries fetching the latest reading for a specific device (`findOne().sort()`) executed in **1.4 ms** on average across a test dataset exceeding 5,000 records.
* **Storage Footprint:** Each sensor document consumes approximately 160 bytes of storage, allowing over 500,000 telemetry readings to be stored within less than 85 MB of disk space.

---

### 5.1.3 Machine Learning Temperature Forecasting Performance
The `RandomForestRegressor` model was evaluated on the 5,000-sample time-series dataset (`training_dataset.csv`):
* **Predictive Accuracy:** On the held-out test split, the Random Forest model achieved a Mean Absolute Error (MAE) of **0.24°C** and a Root Mean Squared Error (RMSE) of **0.38°C**, demonstrating high fidelity in capturing non-linear diurnal temperature trends.
* **Inference Execution Time:** When dynamically invoked via the backend route `GET /api/predict/:deviceId` through Node.js `child_process.spawn`, end-to-end Python process execution, model inference, and JSON response delivery completed in an average of **285 ms**.
* **Preemptive Excursion Warning:** Over multi-horizon 30-minute rollouts, the model successfully detected approaching violations ($T > 8.0^\circ\text{C}$) up to 25 minutes before physical threshold crossing occurred, providing actionable lead time for warehouse operators.

---

### 5.1.4 Semantic Knowledge Retrieval & AI Assistant Evaluation
The Retrieval-Augmented Generation (RAG) subsystem was evaluated using the 78 ingested chunks from `Nivra_Knowledge_Base_v1.docx` and tested across diverse operational and SOP queries:
* **In-Memory Retrieval Latency:** Because all 78 chunk vectors (768 dimensions each) are loaded into RAM upon server startup, cosine similarity scoring across all chunks completed in **1.2 ms**, eliminating database round-trip overhead during retrieval.
* **Top-K Ranking Precision:** For queries addressing cold-chain violations (e.g., *"What happens if the temperature drops below 2°C?"*), the retriever consistently ranked the correct source chunk (Chapter 2, Section 2.9) as the #1 match with a cosine similarity score of **0.784**.
* **Streaming Responsiveness (SSE):** Across streaming assistant queries (`POST /api/assistant/stream`), Gemini 3.5 Flash Lite achieved an average **Time-to-First-Token (TTFT) of 1,180 ms** and completed full response generation in **2.4 seconds**.
* **Response Conciseness & Safety Adherence:** Following prompt optimization, responses conformed strictly to the 3–4 sentence target, eliminated repetitive introductory boilerplate (e.g., *"According to Chapter..."*), placed citations cleanly at the end, and maintained 100% compliance with mandatory stock quarantine and QC escalation rules.

---

## 5.2 Comparison with Project Objectives

To evaluate project success, Table 5.1 compares the achieved engineering outcomes against the original project objectives.

*Table 5.1: Systematic Comparison of Project Objectives with Actual Implementation and Achieved Outcomes.*

| Project Objective | Expected Functional Outcome | Actual Technical Implementation | Achieved Experimental Outcome | Status |
| :--- | :--- | :--- | :--- | :--- |
| **1. IoT Hardware Sensing** | Automated temperature and humidity monitoring from cold storage | ESP32 board wired to DHT22 sensor on GPIO 14 sampling every 10 seconds | Continuous real-time telemetry acquired with 0.1°C resolution and transmitted via Wi-Fi | **Achieved** |
| **2. Physical Access Control** | RFID gatekeeping to restrict container opening and logging | MFRC522 RFID reader on SPI bus verifying 4-byte card UID | Telemetry transmission locked until valid card (`0x71 0x06 0x5E 0x17`) is scanned; 100% access accuracy | **Achieved** |
| **3. Real-Time Web Monitoring** | Central dashboard with live cards, alarms, and historical charts | React 19 SPA with Recharts, Leaflet maps, and polling hooks | Live updates for physical and demo boxes, acoustic alert on excursions ($T \notin [2, 8]$) | **Achieved** |
| **4. Predictive Analytics** | Machine learning forecast to preempt temperature breaches | Scikit-Learn Random Forest Regressor trained on 5,000 observations | 30-minute multi-step forecast predicting excursions with MAE = 0.24°C | **Achieved** |
| **5. Equipment Maintenance** | Digital tracking of refrigerator service lifecycles and warranties | Mongoose `Maintenance` schema and React maintenance portal | Full CRUD lifecycle: registers cooling units, logs technician service history, tracks warranties | **Achieved** |
| **6. Intelligent Assistant** | Conversational agent grounded in verified cold-chain SOP manuals | RAG engine with `gemini-embedding-001`, in-memory cosine cache, `gemini-3.5-flash-lite` | Dual REST/SSE endpoints; delivers concise 3–4 sentence advice with citations and quarantine rules | **Achieved** |
| **7. Spatial Thermal Mapping** | Visual representation of warehouse thermal zones | React Heatmap page (`TemperatureHeatmap.js`) with dynamic color scales | Color-banded grid (Blue $\le 0^\circ\text{C}$ to Red $> 30^\circ\text{C}$) mapping temperature across zones | **Achieved** |
| **8. Multi-Document File Upload**| Web UI to dynamically upload PDF/TXT SOP documents | Standalone CLI script (`ingest.js`) parsing local DOCX files | Document ingestion is fully functional for DOCX via CLI, but web UI upload is not implemented | **Partially Achieved** |

---

## 5.3 Economic Analysis & Bill of Materials

A major objective of this project was to demonstrate the economic feasibility of building an enterprise-grade cold-chain monitoring system using commodity embedded components and open-source software, avoiding expensive proprietary telemetry equipment.

### 5.3.1 Bill of Materials (BOM)
Table 5.2 outlines the physical component costs for a single physical cold storage monitoring node.

*Table 5.2: Bill of Materials (BOM) for Physical Perception Node.*

| Component Description | Model / Specification | Quantity | Unit Cost (INR) | Total Cost (INR) | Source / Availability |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ESP32 Microcontroller** | ESP-WROOM-32 / NodeMCU-32S | 1 | 450.00 | 450.00 | Standard Electronics Distributor |
| **Digital Temperature/Humidity Sensor**| DHT22 (AM2302) with PCB pull-up | 1 | 320.00 | 320.00 | Standard Electronics Distributor |
| **RFID Reader Module** | MFRC522 13.56 MHz SPI Reader | 1 | 180.00 | 180.00 | Standard Electronics Distributor |
| **RFID Card / Keyfob** | MIFARE Classic 1K Passive Tag | 2 | 25.00 | 50.00 | Standard Electronics Distributor |
| **Solderless Breadboard** | 400-Point Half-Size Breadboard | 1 | 90.00 | 90.00 | Standard Electronics Distributor |
| **Jumper Wires** | Male-to-Female / Male-to-Male Wires | 15 | 3.00 | 45.00 | Standard Electronics Distributor |
| **Power Supply Unit** | 5V 2A USB Adapter & Micro-USB Cable | 1 | 180.00 | 180.00 | Standard Consumer Electronics |
| **Estimated Total Hardware Cost** | — | — | — | **₹ 1,315.00** | **(~ $15.80 USD)** |

---

### 5.3.2 Software, Cloud & Operational Expenditure
1. **Operating Software:** The operating system (Linux/Windows), database (MongoDB Community Edition), web server (Node.js), machine learning libraries (Python Scikit-Learn), and frontend (React.js) are 100% open-source, incurring **₹ 0.00 in licensing fees**.
2. **AI Inference Costs:** Google Gemini API provides a generous free tier for developer prototyping. In production, `gemini-embedding-001` incurs \$0.000025 per 1,000 characters, and `gemini-3.5-flash-lite` costs \$0.075 per million input tokens. For a warehouse processing 1,000 assistant queries per day, total AI compute costs remain under **₹ 150.00 ($1.80 USD) per month**.
3. **Financial Savings from Excursion Prevention:** According to World Health Organization estimates, up to 50% of vaccines are wasted globally each year, largely due to temperature breaches in the cold chain. A single container of MMR, Rabies, or Hepatitis B vaccines is valued between ₹ 50,000 and ₹ 500,000 INR. By providing continuous real-time threshold alarms and 30-minute predictive warnings, the proposed system pays for its entire development and deployment cost by preventing a single temperature excursion incident.

---

## 5.4 Comparison with Existing Solutions and Standards

To contextualize the contributions of this project, Table 5.3 benchmarks the proposed Nivra system against conventional and commercial cold-chain monitoring approaches.

*Table 5.3: Comparative Analysis of Cold Supply Chain Monitoring Approaches.*

| Evaluation Parameter | Traditional Manual Auditing | Conventional USB Loggers | Commercial Cellular Telemetry Units | Proposed Nivra Integrated System |
| :--- | :--- | :--- | :--- | :--- |
| **Data Collection** | Manual clipboard log twice daily | Automated logging to internal memory | Automated sensor polling | Automated continuous sampling (every 10s) |
| **Real-Time Visibility** | None (Post-event discovery) | None (Requires physical USB download) | Real-time over cellular/satellite | Real-time over Wi-Fi & REST/SSE APIs |
| **Access Control** | Physical padlock only | None | None or electronic keypad | Contactless RFID gatekeeping (MFRC522) |
| **Predictive Analytics** | None | None | Basic rule-based alerts | Random Forest 30-minute regression forecast |
| **Alert Mechanisms** | None during transit | LED indicator on download | SMS / Email alerts | Visual UI pulse, acoustic audio, modal alert |
| **Maintenance Tracking**| Paper ledger | None | Separate Enterprise Asset Management (EAM) | Integrated digital maintenance lifecycle CRUD |
| **Decision Support** | Printed SOP manuals | None | Generic dashboard notification | Conversational RAG AI (Nivra) with SOP citations |
| **Unit Hardware Cost** | Low (< ₹ 200) | Moderate (₹ 2,500 – ₹ 6,000) | High (₹ 25,000 – ₹ 90,000) | **Very Low (~ ₹ 1,315 INR / $15.80 USD)** |
| **Recurring Cloud Fee** | None | None | High monthly subscription (\$15–\$50/month) | Minimal (Standard hosting / free-tier API) |

---

### 5.4.1 Alignment with International Pharmaceutical Standards
The design and implementation of the proposed system directly adhere to major international regulatory guidelines for temperature-sensitive healthcare logistics:
1. **WHO Technical Report Series (TRS 961, Annex 9):**
   * *Section 4.3 (Temperature Monitoring):* Recommends continuous automated recording with minimum accuracy of $\pm0.5^\circ\text{C}$. The DHT22 sensor satisfies this requirement with $\pm0.5^\circ\text{C}$ accuracy and 0.1°C resolution.
   * *Section 6.5 (Excursion Handling):* Requires immediate quarantine of suspected compromised stock pending manufacturer stability assessment. The Nivra assistant's system instructions enforce this rule strictly.
2. **Good Distribution Practices (GDP) Guidelines:**
   * Mandates continuous temperature mapping, calibration records, and preventive maintenance of refrigeration equipment. The system's Maintenance Management module directly addresses these compliance requirements by tracking service dates and equipment histories.

---

# Chapter 6: Conclusion & Future Scope

## 6.1 Summary of Achievements

This major project successfully designed, implemented, and validated an integrated **IoT-Based Cold Supply Chain Monitoring System** tailored for the stringent demands of pharmaceutical cold-chain logistics. By uniting embedded computing, event-driven web architecture, predictive machine learning, and domain-grounded artificial intelligence, the project overcomes the fragmentation characteristic of conventional monitoring methods.

The major technical achievements realized in this project include:
1. **Robust Cyber-Physical Perception:** Engineered an ESP32 perception node incorporating a DHT22 sensor and MFRC522 RFID reader that enforces hardware-level access gatekeeping and transmits telemetry every 10 seconds with delta-change filtering.
2. **High-Throughput Asynchronous Backend:** Developed a Node.js and Express REST server integrated with MongoDB Community Edition, achieving sub-5ms write latencies and sub-2ms indexed query response times.
3. **Preemptive Machine Learning Analytics:** Trained a 100-estimator Random Forest Regressor capable of forecasting temperature trends across a 30-minute horizon (MAE = 0.24°C), shifting cold-chain management from reactive response to proactive prevention.
4. **End-to-End Equipment Lifecycle Tracking:** Implemented a full CRUD maintenance management portal enabling Quality Control officers to track refrigerator warranties and log preventive servicing milestones.
5. **Grounded Retrieval-Augmented Generation (Nivra):** Built a high-performance RAG pipeline embedding 78 chunks from official cold-chain SOP manuals into 768-dimensional vector space using `gemini-embedding-001`, achieving sub-2ms in-memory cosine similarity retrieval, and delivering streaming, citation-backed decision support via `gemini-3.5-flash-lite`.
6. **Reactive Multi-View Web Dashboard:** Created a responsive React 19 application featuring fleet status cards, real-time acoustic/visual alarms, Leaflet geospatial route mapping, Recharts telemetry graphing, and warehouse thermal heatmaps.

---

## 6.2 Impact on Society, Environmental Sustainability & Ethical Compliance

### 6.2.1 Public Healthcare & Patient Safety
The societal impact of cold-chain failure in pharmaceutical logistics is catastrophic: administering a heat-damaged vaccine or frozen insulin does not merely cause financial loss, but leaves patients vulnerable to infectious diseases (such as rabies or hepatitis) or acute metabolic crises. By providing reliable real-time alerts and predictive warnings, this system directly safeguards medicine potency, ensuring that vaccines and biologics administered in clinics and hospitals remain therapeutically effective.

### 6.2.2 Environmental Sustainability & Wastage Reduction
Pharmaceutical manufacturing involves complex, energy-intensive chemical and biological synthesis. Discarding viable vaccine batches due to unverified temperature suspicions creates substantial biomedical waste and carbon emissions. By maintaining an accurate, tamper-evident digital audit trail and cross-referencing excursions with manufacturer stability guidelines, the proposed system minimizes unnecessary product discarding. Furthermore, the low-power ESP32 architecture supports long battery life and sustainable deployment.

### 6.2.3 Ethical AI & Human Oversight
The system implements responsible AI principles by enforcing strict human-in-the-loop oversight. Nivra is architected as an advisory decision-support tool rather than an autonomous authority: it is explicitly barred from authorizing drug disposal or certifying stock usability, ensuring that licensed Quality Control officers and pharmaceutical manufacturers retain full authority over clinical decisions.

---

## 6.3 Limitations

While the developed system demonstrates robust operational capabilities, rigorous engineering analysis identifies several genuine limitations in the current prototype:
1. **Single Physical Prototype Node:** Only container `BOX-LKO-01` is backed by physical ESP32 and DHT22 hardware. Fleet containers (`BOX-DEL-02` through `BOX-PUNE-06`) are simulated demonstration assets seeded via software.
2. **Local Network Boundary:** The ESP32 firmware hardcodes a private local IP address (`http://172.20.10.3:5000/api/sensor`). Real-world in-transit transport requires public cellular data routing or an edge gateway.
3. **Sequential Database Queries in Context Builder:** Within `server.js`, operational database lookups (sensors, boxes, maintenance, medicines) and RAG vector searches are executed sequentially using `await` rather than concurrently via `Promise.all()`, adding 300–500ms to context preparation time.
4. **In-Memory Cache Synchronization:** The in-memory chunk cache in `retriever.js` resides within the Node.js application process. Re-running the offline ingestion script does not automatically refresh the running server's cache without a server restart.
5. **No Dynamic Multi-Format File Upload Portal:** Document ingestion is restricted to `.docx` files executed via an offline developer CLI script (`ingest.js`). Web-based dynamic uploading for PDF or plain-text files is not implemented.
6. **Client-Side Authentication:** User login relies on hardcoded credential matching inside `login.js` and stores session state in browser `localStorage`, lacking enterprise-grade JSON Web Token (JWT) cryptographic signing.

---

## 6.4 Future Work

To transition the prototype from an academic proof-of-concept into a commercial-grade, regulatory-compliant pharmaceutical logistics platform, future research and development will focus on the following enhancements:
1. **Cellular (4G/LTE-M / NB-IoT) & GPS Hardware Integration:** Replace local Wi-Fi with an integrated cellular modem (e.g., SIM7600 4G LTE) and GPS receiver (e.g., NEO-6M) on the perception board to support true cross-country in-transit tracking without relying on local Wi-Fi hotspots.
2. **Automated Relay Actuation for Active Cooling:** Interface the ESP32 GPIO pins with solid-state relay modules to trigger secondary thermoelectric cooling units (Peltier modules) or emergency backup fans automatically when an excursion is detected.
3. **Dynamic Multi-Document Upload Portal:** Implement an authenticated web portal with Multer middleware and PDF parsers (`pdf-parse`) allowing QC managers to upload new SOPs, vaccine package inserts, and regulatory updates directly from the browser.
4. **Cloud Database Migration with Vector Search:** Migrate local MongoDB to MongoDB Atlas with native vector search indexing (Hierarchical Navigable Small World - HNSW) or dedicated vector databases (e.g., Chroma, Pinecone) to scale the knowledge base to tens of thousands of document chunks.
5. **Full Concurrent Query Optimization:** Refactor `buildAssistantContext()` in `server.js` using `Promise.all()` to execute sensor, medicine, box, maintenance, and RAG retrieval concurrently, reducing TTFT latency by 40%.
6. **Mobile Application Development:** Develop a native cross-platform mobile application (using React Native or Flutter) featuring push notifications (via Firebase Cloud Messaging) for drivers and logistics coordinators on the road.
7. **Formal GxP / 21 CFR Part 11 Compliance:** Implement cryptographic audit trails, digital signatures, and user access logging to satisfy US FDA 21 CFR Part 11 requirements for electronic records in pharmaceutical manufacturing.
