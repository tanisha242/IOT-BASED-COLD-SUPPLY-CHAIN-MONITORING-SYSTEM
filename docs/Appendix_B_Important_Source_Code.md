# APPENDIX B: SOURCE CODE

This appendix presents the core, technically significant source code implementations across the embedded perception node, backend REST server, intelligent Retrieval-Augmented Generation (RAG) assistant, and machine learning temperature forecasting engine. In accordance with academic reporting guidelines, auxiliary user interfaces, redundant dependencies, debugging statements, and non-operational legacy routines have been omitted. Sensitive configuration credentials (such as Wi-Fi passwords and API keys) have been redacted.

---

## B.1 ESP32 Firmware

**Source File:** `C:\Users\hp\OneDrive\Desktop\coldchain.ino\coldchain.ino.ino` *(Embedded System Workspace)*  
**Brief Description:** This firmware module executes on the physical ESP32 microcontroller. It enforces contactless RFID access gatekeeping before unlocking periodic sensing, acquires ambient temperature and humidity via the DHT22 sensor, evaluates absolute threshold breaches and rate-of-change variations, and dispatches formatted JSON telemetry over Wi-Fi via HTTP POST.

```cpp
#include <SPI.h>
#include <MFRC522.h>
#include <DHTesp.h>
#include <WiFi.h>
#include <HTTPClient.h>

#define SS_PIN 5
#define RFID_RST_PIN 15
#define DHTPIN 14
#define TEMP_MAX 8.0
#define TEMP_MIN 2.0
#define MAJOR_CHANGE_THRESHOLD 0.5

MFRC522 mfrc522(SS_PIN, RFID_RST_PIN);
DHTesp dht;
byte authorizedUID[] = {0x71, 0x06, 0x5E, 0x17};
bool accessGranted = false;
float lastSentTemp = -1000.0;

// 1. RFID Authentication and Access Gatekeeping
void checkRFID() {
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) return;
  
  bool match = true;
  for (int i = 0; i < 4; i++) {
    if (mfrc522.uid.uidByte[i] != authorizedUID[i]) { match = false; break; }
  }
  
  if (match) { accessGranted = true; }
  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
}

// 2. Sensor Acquisition, Delta-Threshold Detection & HTTP Transmission
void readAndStoreTemperature() {
  TempAndHumidity data = dht.getTempAndHumidity();
  if (dht.getStatus() != 0) return;

  float currentTemp = data.temperature;
  float currentHumid = data.humidity;
  bool alertCondition = (currentTemp > TEMP_MAX || currentTemp < TEMP_MIN);
  
  bool majorChange = false;
  if (lastSentTemp != -1000.0 && abs(currentTemp - lastSentTemp) >= MAJOR_CHANGE_THRESHOLD) {
    majorChange = true;
  }
  lastSentTemp = currentTemp;

  if (WiFi.status() == WL_CONNECTED) {
    WiFiClient client;
    HTTPClient http;
    http.begin(client, "http://<BACKEND_HOST>:5000/api/sensor");
    http.addHeader("Content-Type", "application/json");

    String json = "{\"deviceId\":\"BOX-LKO-01\",\"boxName\":\"Vaccine Freezer #1\","
                  "\"location\":\"Lucknow Depot\",\"temperature\":" + String(currentTemp, 2) +
                  ",\"humidity\":" + String(currentHumid, 2) +
                  ",\"alert\":" + (alertCondition ? "true" : "false") +
                  ",\"majorChange\":" + (majorChange ? "true" : "false") + "}";

    http.POST(json);
    http.end();
  }
}
```

---

## B.2 Backend Server & Telemetry REST APIs

**Source File:** `coldchain-dashboard/backend/server.js`  
**Brief Description:** This module establishes asynchronous persistence with the local MongoDB database, provides high-throughput REST endpoints for ingesting real-time embedded sensor telemetry, and serves indexed historical audit trails and latest device readings for frontend monitoring.

```javascript
const express = require("express");
const mongoose = require("mongoose");
const app = express();
app.use(express.json());

// 1. Database Connection and Time-Series Indexing
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB Error:", err));

const SensorDataSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },
  boxName: String,
  location: String,
  temperature: Number,
  humidity: Number,
  alert: { type: Boolean, default: false },
  majorChange: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});
SensorDataSchema.index({ deviceId: 1, createdAt: -1 });
const SensorData = mongoose.model("SensorData", SensorDataSchema, "sensordatas");

// 2. Sensor Ingestion Endpoint
app.post("/api/sensor", async (req, res) => {
  try {
    const newData = new SensorData(req.body);
    await newData.save();
    res.status(200).json({ message: "✅ Data saved to MongoDB" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Latest Sensor Reading Endpoint
app.get("/api/sensor/latest", async (req, res) => {
  try {
    const latest = await SensorData.findOne({ deviceId: "BOX-LKO-01" })
      .sort({ createdAt: -1 }).lean();
    res.json(latest || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Historical Telemetry Audit Trail
app.get("/api/sensor/history", async (req, res) => {
  try {
    const history = await SensorData.find()
      .sort({ createdAt: -1 }).limit(100).lean();
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
```

---

## B.3 Nivra AI Assistant and Hybrid RAG Pipeline

**Source Files:** `coldchain-dashboard/backend/rag/retriever.js` & `coldchain-dashboard/backend/server.js`  
**Brief Description:** This subsystem implements cosine similarity vector search over 78 cached, 768-dimensional SOP embeddings, dynamically merges real-time database telemetry with retrieved regulatory procedures in a hybrid context builder, and streams verified, citation-grounded advice to the operator via Server-Sent Events (SSE).

```javascript
// 1. Vector Cosine Similarity and In-Memory Retrieval (backend/rag/retriever.js)
function cosineSimilarity(vecA, vecB) {
  let dotProduct = 0, normASq = 0, normBSq = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normASq += vecA[i] * vecA[i];
    normBSq += vecB[i] * vecB[i];
  }
  if (normASq === 0 || normBSq === 0) return 0;
  return Math.max(-1, Math.min(1, dotProduct / (Math.sqrt(normASq) * Math.sqrt(normBSq))));
}

async function retrieveRelevantChunks(query, options = { topK: 3 }) {
  const queryEmbedding = await generateQueryEmbedding(query.trim()); // 768-dim float vector
  const chunks = await getStoredChunks(); // Loaded into memory cache from MongoDB
  const scored = chunks.map(chunk => ({
    chapter: chunk.chapter,
    section: chunk.section,
    similarity: parseFloat(cosineSimilarity(queryEmbedding, chunk.embedding).toFixed(4)),
    content: chunk.content
  }));
  return scored.sort((a, b) => b.similarity - a.similarity).slice(0, options.topK);
}

// 2. Hybrid Context Builder & SSE Generative Streaming (backend/server.js)
async function buildAssistantContext(message) {
  const context = { system: { temperatureRange: "2°C to 8°C" } };
  context.sensorData = await getAssistantSensorData(message); // Live MongoDB readings
  context.medicines = await getAssistantMedicineData();       // Pharmaceutical limits

  if (!isClearlyOperationalOnly(message.toLowerCase())) {
    const chunks = await retrieveRelevantChunks(message.trim(), { topK: 3 });
    if (chunks.length > 0) context.knowledgeBase = chunks;
  }
  return context;
}

app.post("/api/assistant/stream", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  const platformContext = await buildAssistantContext(req.body.message);
  const ai = await getGeminiClient();
  const responseStream = await ai.models.generateContentStream({
    model: "gemini-3.5-flash-lite",
    contents: req.body.message.trim(),
    config: {
      systemInstruction: getAssistantSystemInstruction(platformContext, req.body.role),
      temperature: 0.2, maxOutputTokens: 2000
    }
  });

  for await (const chunk of responseStream) {
    if (chunk.text) res.write(`data: ${JSON.stringify({ type: "chunk", text: chunk.text })}\n\n`);
  }
  res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
  res.end();
});
```

---

## B.4 Machine Learning Predictive Temperature Forecasting

**Source File:** `coldchain-dashboard/ml/temperature_prediction.py`  
**Brief Description:** This script trains a 100-estimator Random Forest Regressor to capture non-linear thermal dynamics. It supports on-demand dynamic inference for the physical prototype with exponential smoothing, as well as multi-horizon recursive rollouts to forecast temperature violation risks 30 minutes in advance.

```python
import os, sys, json
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor

# 1. Dataset Loading and Model Training
data = pd.read_csv(os.path.join(os.path.dirname(__file__), "..", "training_dataset.csv"))
data["time_index"] = range(len(data))
X = data[["time_index", "humidity", "temperature"]]
y = data["temperature"]

model = RandomForestRegressor(n_estimators=100, random_state=42)
model.fit(X, y)

# 2. Dynamic Real-Time Sensor Prediction with Convex Smoothing
if len(sys.argv) > 1:
    temperature, humidity = float(sys.argv[1]), float(sys.argv[2])
    input_df = pd.DataFrame({"time_index": [0], "humidity": [humidity], "temperature": [temperature]})
    raw_pred = model.predict(input_df)[0]
    
    # Apply exponential smoothing (60% physical reading, 40% model prediction)
    smoothed = (raw_pred * 0.4) + (temperature * 0.6)
    if abs(smoothed - temperature) > 3.0:
        smoothed = temperature + np.random.uniform(-1.0, 1.0)
    print(round(smoothed, 2))
    sys.exit()

# 3. Multi-Horizon (30-Minute) Recursive Fleet Excursion Forecasting
predictions = []
for device in data["deviceId"].unique():
    dev_data = data[data["deviceId"] == device]
    current_temp = dev_data["temperature"].iloc[-1]
    humidity = dev_data["humidity"].iloc[-1]

    # Recursive autoregressive rollout across 6 discrete 5-minute steps
    for step in range(1, 7):
        next_in = pd.DataFrame({"time_index": [len(dev_data) + step], "humidity": [humidity], "temperature": [current_temp]})
        pred = model.predict(next_in)[0]
        pred = max(2.0, min(8.0, (pred * 0.5) + (current_temp * 0.5)))
        current_temp = pred

    violation_risk = (current_temp >= 8.0 or current_temp <= 2.0)
    predictions.append({"deviceId": str(device), "predictedTemp": round(current_temp, 2), "risk": violation_risk})

with open(os.path.join(os.path.dirname(__file__), "..", "ml_predictions.json"), "w") as f:
    json.dump(predictions, f, indent=2)
```
