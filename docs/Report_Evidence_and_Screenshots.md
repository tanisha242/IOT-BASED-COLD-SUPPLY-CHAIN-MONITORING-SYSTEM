# Report Evidence, Screenshots & Verification Guide
## IoT-Based Cold Supply Chain Monitoring System

**Academic Deliverable:** Evidence Catalog for Major Project Report  
**Project Title:** IoT-Based Cold Supply Chain Monitoring System  
**Date:** November 2026  

---

## 1. Overview and Purpose of This Document

This document serves as an exhaustive visual, experimental, and empirical evidence catalog designed to accompany the final-year B.Tech major project report. It maps every major functional claim, hardware connection, database schema, algorithm, and user interface component to exact physical photographs, software screenshots, database queries, experimental logs, and test results.

Every figure and screenshot described in this guide includes:
- **Recommended Chapter & Section:** Exact location in the report where the visual evidence belongs.
- **Academic Figure Caption:** Formal descriptive caption suitable for academic submission.
- **Technical Description:** What the visual demonstrates and how to generate/capture it.
- **Supporting Source Files:** Underlying code files responsible for producing the visual output.

---

## 2. Hardware Prototype Photographs

| Item / Photo ID | Recommended Chapter & Section | Formal Academic Figure Caption | How to Capture / Technical Description | Supporting Source Files |
| :--- | :--- | :--- | :--- | :--- |
| **PHOTO-01** | **Chapter 4 (Section 4.1.1)** | *Figure 4.1: Physical prototype assembly of the perception node showing ESP32, DHT22 sensor, and MFRC522 RFID reader on a solderless breadboard.* | Photograph the assembled breadboard prototype. Show the ESP32 connected to the DHT22 digital sensor (GPIO 14) and MFRC522 RFID reader (GPIO 5, 15, 18, 19, 23) powered via USB. | `coldchain.ino` |
| **PHOTO-02** | **Chapter 4 (Section 4.2.1)** | *Figure 4.10: Close-up view of the MFRC522 RFID reader interface during contactless card authorization.* | Capture the 13.56 MHz RFID card tapped against the MFRC522 antenna coil, highlighting the contactless security gatekeeping mechanism. | `coldchain.ino:51–57, 284–300` |
| **PHOTO-03** | **Chapter 4 (Section 4.2.1)** | *Figure 4.11: Close-up view of the DHT22 (AM2302) capacitive sensor mounted with thermal decoupling from the microcontroller.* | Photograph the DHT22 sensor module showing the 3-pin connection (VCC, GND, DATA with pull-up resistor) positioned away from heat sources. | `coldchain.ino:58–60, 170–187` |

---

## 3. Application & User Interface Screenshots

| Screenshot ID | Recommended Chapter & Section | Formal Academic Figure Caption | How to Capture / Technical Description | Supporting Source Files |
| :--- | :--- | :--- | :--- | :--- |
| **SCREEN-01** | **Chapter 4 (Section 4.1.7)** | *Figure 4.7: Main fleet monitoring dashboard displaying real-time telemetry cards, operational parameters, and temperature excursion indicators.* | Open `http://localhost:3000/dashboard` in a browser. Capture the full fleet view showing `BOX-LKO-01` (live hardware box) and fleet boxes with temperature, humidity, and alert badges. | `src/pages/dashboard.js`, `src/pages/boxes.js` |
| **SCREEN-02** | **Chapter 4 (Section 4.1.7)** | *Figure 4.8: Interactive warehouse spatial heatmap visualizing thermal distribution across storage zones with dynamic color banding.* | Open `http://localhost:3000/temperature`. Capture the multi-zone warehouse layout showing thermal color transitions (Blue $\le 0^\circ\text{C}$ to Red $> 30^\circ\text{C}$). | `src/pages/TemperatureHeatmap.js`, `src/styles/temperature.css` |
| **SCREEN-03** | **Chapter 4 (Section 4.1.7)** | *Figure 4.9: Container drill-down analysis interface featuring interactive Leaflet shipment route mapping and Recharts telemetry curves.* | Open `http://localhost:3000/box/BOX-LKO-01` or `BOX-DEL-02`. Capture the view displaying the Leaflet OpenStreetMap route, checkpoints passed, and historical temperature/humidity trend graphs. | `src/pages/BoxDetails.js`, `src/styles/boxdetails.css` |
| **SCREEN-04** | **Chapter 4 (Section 4.1.4)** | *Figure 4.4: Digital Equipment Maintenance Management interface displaying asset lifecycles, warranty expirations, and technician service records.* | Open `http://localhost:3000/maintenance`. Capture the table of registered refrigeration units, next scheduled service deadlines, and the service logging modal. | `src/pages/Maintenance.js`, `models/Maintenance.js` |
| **SCREEN-05** | **Chapter 4 (Section 4.1.6)** | *Figure 4.6: Nivra Multimodal AI Assistant interface exhibiting real-time token streaming, voice input controls, and unobtrusive SOP citations.* | Open the Nivra floating modal on `http://localhost:3000`. Submit a hybrid query (e.g., *"Box 1 is at 9.2°C, what should I do?"*). Capture the streamed response showing the citation `(Ref: Chapter 4, Section 4.5)`. | `src/components/AIAssistant/AIAssistant.js`, `backend/server.js:1237–1355` |
| **SCREEN-06** | **Chapter 4 (Section 4.1.7)** | *Figure 4.12: Master Medical Inventory directory listing pharmaceutical drug specifications, temperature tolerances, and storage classifications.* | Open `http://localhost:3000/inventory`. Capture the table detailing 10 critical drugs/vaccines (Insulin, MMR, Hepatitis B, BCG, Polio) with required storage temperatures (2–8°C or frozen). | `src/pages/MedicalInventory.js`, `src/pages/medicines.js` |
| **SCREEN-07** | **Chapter 4 (Section 4.1.2)** | *Figure 4.13: Real-time excursion modal alert and acoustic trigger displayed upon temperature breach.* | Induce an excursion ($T > 8^\circ\text{C}$). Capture the modal popup (`AlertModal.js`) on the dashboard displaying the device ID, excursion temperature, and required operator actions. | `src/components/AlertModel.js`, `src/pages/dashboard.js:54–65` |
| **SCREEN-08** | **Chapter 4 (Section 4.1.7)** | *Figure 4.14: Logistics Administrator shipment dispatch interface and printable Transport Compliance Certificate.* | Log in as `admin1` (`password: admin123`) $\rightarrow$ `/admin-dashboard1`. Capture the assigned shipment card and the printable Transport Certificate dialog triggered via `window.print()`. | `src/pages/AdminDashboard1.js`, `src/pages/adminData.js` |

---

## 4. Database Architecture & MongoDB Query Screenshots

| Screenshot ID | Recommended Chapter & Section | Formal Academic Figure Caption | Query Command & Technical Description | Supporting Database Model |
| :--- | :--- | :--- | :--- | :--- |
| **DB-01** | **Chapter 4 (Section 4.1.2)** | *Figure 4.15: MongoDB Compass view of the 'sensordatas' time-series collection showing indexed telemetry documents.* | Open MongoDB Compass $\rightarrow$ `coldchain_new.sensordatas`. Capture documents showing `deviceId`, `temperature`, `humidity`, `alert`, `majorChange`, and `createdAt` with timestamp indexes. | `models/SensorData.js` |
| **DB-02** | **Chapter 4 (Section 4.1.4)** | *Figure 4.16: MongoDB Compass view of the 'maintenance' collection displaying equipment lifecycle metadata and embedded service audit logs.* | Open MongoDB Compass $\rightarrow$ `coldchain_new.maintenance`. Capture a document showing `manufacturingDate`, `warrantyExpiry`, and the embedded array `services[]`. | `models/Maintenance.js` |
| **DB-03** | **Chapter 4 (Section 4.1.5)** | *Figure 4.17: MongoDB Compass view of the 'knowledge_chunks' vector collection verifying 78 chunks with 768-dimensional embeddings.* | Run query `db.knowledge_chunks.findOne({}, {embedding: 1, chapter: 1, section: 1})`. Capture the document verifying the 768-element floating-point array and chapter metadata. | `models/KnowledgeChunk.js` |
| **DB-04** | **Chapter 4 (Section 4.1.2)** | *Figure 4.18: MongoDB aggregation query execution in MongoDB Shell demonstrating compound index optimization.* | In `mongosh`, execute: `db.sensordatas.find({deviceId: "BOX-LKO-01"}).sort({createdAt: -1}).limit(5).explain("executionStats")`. Capture the output showing index scan (`IXSCAN`). | `backend/server.js:57–60` |

---

## 5. API Testing, CLI Logs & Machine Learning Outputs

| Output ID | Recommended Chapter & Section | Formal Academic Figure Caption | Source Command & Technical Description | Supporting Source Files |
| :--- | :--- | :--- | :--- | :--- |
| **API-01** | **Chapter 4 (Section 4.1.2)** | *Figure 4.2: Postman REST API test validating the telemetry ingestion endpoint (POST /api/sensor).* | In Postman, issue `POST http://localhost:5000/api/sensor` with body `{ "deviceId": "BOX-LKO-01", "temperature": 5.4, "humidity": 52, "alert": false }`. Capture HTTP 200 OK response. | `backend/server.js:735–746` |
| **CLI-01** | **Chapter 4 (Section 4.1.5)** | *Figure 4.5: Terminal execution output of the standalone RAG ingestion pipeline (node backend/rag/ingest.js).* | In terminal, run `node backend/rag/ingest.js`. Capture console output verifying the 7/7 ingestion steps, document parsing, batch vectorization, and 78 stored chunks. | `backend/rag/ingest.js` |
| **ML-01** | **Chapter 4 (Section 4.1.3)** | *Figure 4.3: Random Forest temperature forecasting script output and exported 30-minute violation predictions.* | Run `python ml/temperature_prediction.py`. Capture terminal output displaying the 6-step recursive forecast (5 to 30 mins) and the resulting `ml_predictions.json` file. | `ml/temperature_prediction.py`, `ml_predictions.json` |
| **TEST-01** | **Chapter 4 (Section 4.3)** | *Figure 4.19: Terminal output of the automated RAG style and safety evaluation test across 7 benchmark scenarios.* | Run `node scratch/test_style_evaluation.js`. Capture the test results demonstrating 3-sentence answers, source citations, and adherence to quarantine safety protocols. | `scratch/test_style_evaluation.js` |
| **SERIAL-01** | **Chapter 4 (Section 4.1.1)** | *Figure 4.20: ESP32 Arduino Serial Monitor log demonstrating Wi-Fi connection, RFID verification, and HTTP telemetry transmission.* | Open Arduino Serial Monitor at 115200 baud. Capture output showing `WiFi Connected!`, `*** ACCESS GRANTED ***`, and `HTTP Response Code: 200` from backend. | `coldchain.ino` |

---

## 6. Complete Architectural & Engineering Diagrams

The following five architectural and engineering diagrams are formally defined for direct inclusion in the report:

### Diagram 1: System Architecture Diagram (Mermaid)
* **Recommended Location:** Chapter 3, Section 3.2.1 (*Figure 3.1*)
* **Rendered in Report:** Included in `Major_Project_Report_Chapters_3_to_6.md`.

### Diagram 2: Hardware Pin Interconnection Schematic (Mermaid)
* **Recommended Location:** Chapter 3, Section 3.2.2 (*Figure 3.2*)
* **Rendered in Report:** Included in `Major_Project_Report_Chapters_3_to_6.md`.

### Diagram 3: Data Flow Diagram (Level 1)
* **Recommended Location:** Chapter 3, Section 3.2.3 (*Figure 3.3*)
* **Rendered in Report:** Included in `Major_Project_Report_Chapters_3_to_6.md`.

### Diagram 4: System Sequence Diagram for Excursions & RAG
* **Recommended Location:** Chapter 3, Section 3.2.4 (*Figure 3.4*)
* **Rendered in Report:** Included in `Major_Project_Report_Chapters_3_to_6.md`.

### Diagram 5: Entity-Relationship (ER) Database Architecture Diagram
* **Recommended Location:** Chapter 3, Section 3.2.5 (*Figure 3.5*)
* **Mermaid Code Definition:**

```mermaid
erDiagram
    SensorData {
        ObjectId _id PK
        string deviceId FK
        string boxName
        string location
        float temperature
        float humidity
        boolean alert
        boolean majorChange
        float latitude
        float longitude
        date createdAt
    }

    Box {
        string deviceId PK
        string boxName
        string location
        string storageType
        float minTemp
        float maxTemp
        string capacity
        array medicines
        string assignedTo
    }

    Medicine {
        string medicineId PK
        string name
        string category
        float minTemp
        float maxTemp
        float humidityLimit
        string storageType
    }

    Maintenance {
        ObjectId _id PK
        string deviceId PK,FK
        date manufacturingDate
        date activationDate
        date warrantyExpiry
        int totalServicesRequired
        date nextServiceDate
        array services
    }

    KnowledgeChunk {
        ObjectId _id PK
        string documentId
        string documentName
        string chapter
        string section
        int chunkIndex
        string content
        array embedding
        object metadata
        date createdAt
    }

    Box ||--o{ SensorData : "generates telemetry"
    Box ||--|| Maintenance : "possesses maintenance lifecycle"
    Box }o--o{ Medicine : "stores assigned batches"
```
*Figure 3.5: Entity-Relationship (ER) Diagram of the MongoDB Database Architecture.*

---

## 7. Verification Checklist for Major Project Submission

Before submitting the major project report, verify that the following items are complete:
- [x] All three core report deliverables are generated (`Complete_Project_Analysis.md`, `Major_Project_Report_Chapters_3_to_6.md`, `Report_Evidence_and_Screenshots.md`).
- [x] Hardware claims match physical prototype reality (ESP32, DHT22, MFRC522; GSM/LED matrix accurately reported as absent from physical prototype).
- [x] Mathematical equations are written in standard KaTeX/LaTeX format ($T \in [2^\circ\text{C}, 8^\circ\text{C}]$, Cosine Similarity formula, Random Forest MSE split formula, Convex Smoothing equation).
- [x] All 20 test cases in Table 4.3 are categorized as Verified, with verified code references cited.
- [x] Bill of Materials (BOM) reflects genuine market prices in Indian Rupees (Total: ₹ 1,315 INR / $15.80 USD).
- [x] Pharmaceutical cold-chain standards (WHO TRS 961 Annex 9, GDP guidelines) are properly cited.
- [x] Inconsistencies and limitations (e.g., single physical device, offline CLI ingestion for DOCX, sequential `await` queries) are transparently disclosed.

*(End of Report Evidence & Screenshots Guide)*
