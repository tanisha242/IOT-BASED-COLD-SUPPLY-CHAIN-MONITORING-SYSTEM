const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
let geminiClient = null;

async function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  if (!geminiClient) {
    const { GoogleGenAI } = await import("@google/genai");

    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });
  }

  return geminiClient;
}
const { spawn } = require("child_process");
const fs = require("fs");
const Maintenance = require("../models/Maintenance");
const { retrieveRelevantChunks } = require("./rag/retriever");

const app = express();

// ===================================
// 1️⃣ Middleware
// ===================================
app.use(express.json());
app.use(cors());

// ===================================
// 2️⃣ MongoDB Connection
// ===================================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ MongoDB Error:", err));


// ===================================
// 3️⃣ Schema & Model
// ===================================
const SensorDataSchema = new mongoose.Schema({
  deviceId: String,
  boxName: String,
  location: String,
  temperature: Number,
  humidity: Number,
  alert: Boolean,
  majorChange: Boolean,
  latitude: Number,
  longitude: Number,
  createdAt: { type: Date, default: Date.now }
});

SensorDataSchema.index({ deviceId: 1, createdAt: -1 });

const SensorData = mongoose.model("SensorData", SensorDataSchema, "sensordatas");

const BoxSchema = new mongoose.Schema({
  deviceId: String,
  boxName: String,
  location: String,
  medicines: [String]
});

const Box = mongoose.model("Box", BoxSchema, "boxes");

const MedicineSchema = new mongoose.Schema({
  name: String,
  minTemp: Number,
  maxTemp: Number,
  humidityRange: String
});

const Medicine = mongoose.model("Medicine", MedicineSchema, "medicines");


// ===================================
// AI Assistant - Data Context Builder
// ===================================

const LIVE_DEVICE_ID = process.env.LIVE_DEVICE_ID || "";

function getDataSource(deviceId) {
  if (
    LIVE_DEVICE_ID &&
    deviceId === LIVE_DEVICE_ID
  ) {
    return "LIVE HARDWARE DATA";
  }

  return "DEMONSTRATION DATA";
}


// -----------------------------------
// Get latest sensor data
// -----------------------------------

// -----------------------------------
// Get latest or targeted sensor data
// -----------------------------------

async function getAssistantSensorData(message) {
  const lowerMessage = message.toLowerCase();

  const deviceMatch = message.match(/BOX-[A-Z]+-\d+/i);
  const requestedDeviceId = deviceMatch
    ? deviceMatch[0].toUpperCase()
    : null;

  const historyKeywords = [
    "history",
    "historical",
    "past",
    "yesterday",
    "last 24",
    "last 50",
    "previous",
    "timeline",
    "trend",
    "over time",
    "log",
    "logs"
  ];

  const isHistoricalQuery = historyKeywords.some(keyword =>
    lowerMessage.includes(keyword)
  );

  // ---------------------------------
  // 1. If user explicitly asks for history
  // ---------------------------------
  if (isHistoricalQuery) {
    let query = {};
    if (requestedDeviceId) {
      query.deviceId = requestedDeviceId;
    }

    const history = await SensorData.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const formattedHistory = history.map(sensor => ({
      deviceId: sensor.deviceId,
      boxName: sensor.boxName,
      location: sensor.location,
      temperature: sensor.temperature,
      humidity: sensor.humidity,
      alert: sensor.alert,
      majorChange: sensor.majorChange,
      createdAt: sensor.createdAt,
      dataSource: getDataSource(sensor.deviceId)
    }));

    console.log(
      `📊 Historical sensor records included in AI context (${formattedHistory.length} records):`,
      requestedDeviceId || "all devices"
    );

    return {
      type: "historical_sensor",
      data: formattedHistory
    };
  }

  // ---------------------------------
  // 2. If user asks about a specific box (current reading only)
  // ---------------------------------
  if (requestedDeviceId) {
    const sensor = await SensorData.findOne({
      deviceId: requestedDeviceId
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!sensor) {
      return {
        type: "sensor",
        data: `No sensor data found for ${requestedDeviceId}.`
      };
    }

    const latest = {
      deviceId: sensor.deviceId,
      boxName: sensor.boxName,
      location: sensor.location,
      temperature: sensor.temperature,
      humidity: sensor.humidity,
      alert: sensor.alert,
      majorChange: sensor.majorChange,
      latitude: sensor.latitude,
      longitude: sensor.longitude,
      createdAt: sensor.createdAt,
      dataSource: getDataSource(sensor.deviceId)
    };

    console.log("📊 Latest sensor reading:", latest);

    return {
      type: "sensor",
      data: latest
    };
  }

  // ---------------------------------
  // 3. Questions about temperature, humidity, sensor, boxes, current status
  // ---------------------------------
  const sensorKeywords = [
    "temperature",
    "temp",
    "humidity",
    "sensor",
    "reading",
    "readings",
    "box",
    "boxes",
    "cold storage",
    "current status",
    "status",
    "condition",
    "conditions"
  ];

  const asksAboutSensor = sensorKeywords.some(keyword =>
    lowerMessage.includes(keyword)
  );

  if (!asksAboutSensor) {
    return null;
  }

  // ---------------------------------
  // Retrieve ONLY latest record per device using MongoDB Aggregation
  // ---------------------------------
  const latestSensorData = await SensorData.aggregate([
    {
      $sort: {
        createdAt: -1
      }
    },
    {
      $group: {
        _id: "$deviceId",
        latest: {
          $first: "$$ROOT"
        }
      }
    },
    {
      $replaceRoot: {
        newRoot: "$latest"
      }
    }
  ]);

  const readings = latestSensorData.map(sensor => ({
    deviceId: sensor.deviceId,
    boxName: sensor.boxName,
    location: sensor.location,
    temperature: sensor.temperature,
    humidity: sensor.humidity,
    alert: sensor.alert,
    majorChange: sensor.majorChange,
    createdAt: sensor.createdAt,
    dataSource: getDataSource(sensor.deviceId)
  }));

  console.log("📊 Sensor records included in AI context:", latestSensorData.length);

  return {
    type: "sensor",
    data: readings
  };
}


// -----------------------------------
// Get box information
// -----------------------------------

async function getAssistantBoxData() {
  const boxes = await Box
    .find()
    .lean();

  return boxes.map(box => ({
    deviceId: box.deviceId,
    boxName: box.boxName,
    location: box.location,
    medicines: box.medicines,
    dataSource: getDataSource(box.deviceId)
  }));
}


// -----------------------------------
// Get medicine information
// -----------------------------------

async function getAssistantMedicineData() {
  const medicines = await Medicine
    .find()
    .lean();

  return medicines.map(medicine => ({
    name: medicine.name,
    minTemp: medicine.minTemp,
    maxTemp: medicine.maxTemp,
    humidityRange: medicine.humidityRange
  }));
}


// -----------------------------------
// Get maintenance information
// -----------------------------------

async function getAssistantMaintenanceData() {
  const maintenance = await Maintenance
    .find()
    .sort({ deviceId: 1 })
    .lean();

  return maintenance.map(record => ({
    deviceId: record.deviceId,
    manufacturingDate: record.manufacturingDate,
    activationDate: record.activationDate,
    warrantyExpiry: record.warrantyExpiry,
    totalServicesRequired:
      record.totalServicesRequired,
    nextServiceDate:
      record.nextServiceDate,

    services: record.services || []
  }));
}


// -----------------------------------
// Get ML prediction information
// -----------------------------------

function getAssistantPredictionData() {
  try {
    const filePath = path.join(
      __dirname,
      "..",
      "ml_predictions.json"
    );

    const data = fs.readFileSync(
      filePath,
      "utf8"
    );

    return JSON.parse(data);

  } catch (error) {
    console.log(
      "AI prediction context error:",
      error.message
    );

    return null;
  }
}

// ===================================
// Build AI Context
// ===================================

function isClearlyOperationalOnly(lowerMessage) {
  // If the query contains action, procedural, troubleshooting, guideline or SOP terms, it is NOT operational-only
  const actionOrGuidelineTerms = [
    "what should", "what to do", "what can i do", "what must", "how should", "how to", "how do", "how can",
    "how frequently", "how often", "procedure", "protocol", "guideline", "sop", "standard", "steps", "action",
    "recommend", "power failure", "power cut", "outage", "blackout", "breakdown",
    "above 8", "below 2", "excursion", "breach", "exceed", "spoilage", "degrade",
    "fefo", "fifo", "first expiry", "best practice", "preventive maintenance procedure",
    "explain fefo", "explain fifo", "kya kare", "kya karna", "tarika", "nirdesh"
  ];

  const hasActionOrGuideline = actionOrGuidelineTerms.some(term => lowerMessage.includes(term));
  if (hasActionOrGuideline) {
    return false; // Hybrid or knowledge question
  }

  // Pure status/reading/telemetry inquiries
  const pureOperationalPatterns = [
    /current\s+temp/,
    /current\s+reading/,
    /current\s+status/,
    /current\s+humidity/,
    /current\s+maintenance\s+status/,
    /live\s+reading/,
    /live\s+temp/,
    /latest\s+reading/,
    /latest\s+temp/,
    /where\s+is\s+box/,
    /location\s+of/,
    /history\s+of\s+box/,
    /last\s+\d+\s+readings/
  ];

  return pureOperationalPatterns.some(pattern => pattern.test(lowerMessage));
}

async function buildAssistantContext(message) {
  const lowerMessage = message.toLowerCase();

  const context = {
    system: {
      project:
        "IoT-Based Cold Supply Chain Monitoring System",

      description:
        "A cold-chain monitoring platform for medicine storage and transportation.",

      temperatureRange:
        "The dashboard uses 2°C to 8°C as the cold-chain temperature range.",

      liveHardwareDevice:
        LIVE_DEVICE_ID || "Not configured",

      importantDataRule:
        "Only the configured LIVE_DEVICE_ID represents the physical hardware device. Other device data is demonstration data."
    }
  };


  // ---------------------------------
  // 1. Sensor information
  // ---------------------------------

  const sensorData =
    await getAssistantSensorData(message);

  if (sensorData) {
    context.sensorData = sensorData;
  }


  // ---------------------------------
  // 2. Box information (static details)
  // ---------------------------------

  const asksAboutBoxDetails = [
    "box info",
    "box details",
    "container info",
    "storage info",
    "which medicine"
  ].some(keyword =>
    lowerMessage.includes(keyword)
  );

  if (asksAboutBoxDetails) {
    context.boxes =
      await getAssistantBoxData();
  }


  // ---------------------------------
  // 3. Maintenance information
  // ---------------------------------

  const asksAboutMaintenance = [
    "maintenance",
    "maintain",
    "service",
    "serviced",
    "technician",
    "warranty",
    "repair"
  ].some(keyword =>
    lowerMessage.includes(keyword)
  );

  if (asksAboutMaintenance) {
    const maintenanceData = await getAssistantMaintenanceData();
    const deviceMatch = message.match(/BOX-[A-Z]+-\d+/i);
    const requestedDeviceId = deviceMatch ? deviceMatch[0].toUpperCase() : null;

    if (requestedDeviceId) {
      context.maintenance = maintenanceData.filter(m => m.deviceId === requestedDeviceId);
    } else {
      context.maintenance = maintenanceData;
    }
    console.log("📊 Maintenance records included in AI context:", context.maintenance.length);
  }


  // ---------------------------------
  // 4. Medicine information
  // ---------------------------------

  const asksAboutMedicine = [
    "medicine",
    "medicines",
    "vaccine",
    "vaccines",
    "insulin",
    "plasma",
    "inventory",
    "drug"
  ].some(keyword =>
    lowerMessage.includes(keyword)
  );

  if (asksAboutMedicine) {
    context.medicines =
      await getAssistantMedicineData();
  }


  // ---------------------------------
  // 5. Prediction information
  // ---------------------------------

  const asksAboutPrediction = [
    "prediction",
    "predict",
    "forecast",
    "future temperature",
    "30 minute",
    "30 minutes",
    "overheat",
    "overheating"
  ].some(keyword =>
    lowerMessage.includes(keyword)
  );

  if (asksAboutPrediction) {
    context.predictions =
      getAssistantPredictionData();
  }


  // ---------------------------------
  // 6. Alert information
  // ---------------------------------

  const asksAboutAlerts = [
    "alert",
    "alerts",
    "warning",
    "warnings",
    "alarm",
    "alarms"
  ].some(keyword =>
    lowerMessage.includes(keyword)
  );

  if (asksAboutAlerts) {
    const alerts = await SensorData
      .find({
        majorChange: true
      })
      .sort({
        createdAt: -1
      })
      .limit(10)
      .lean();

    context.alerts = alerts.map(alert => ({
      deviceId: alert.deviceId,
      boxName: alert.boxName,
      location: alert.location,
      temperature: alert.temperature,
      humidity: alert.humidity,
      alert: alert.alert,
      majorChange: alert.majorChange,
      createdAt: alert.createdAt,
      dataSource: getDataSource(
        alert.deviceId
      )
    }));
  }

  // ---------------------------------
  // 7. Knowledge Base (RAG)
  // ---------------------------------
  if (!isClearlyOperationalOnly(lowerMessage)) {
    try {
      const knowledgeChunks = await retrieveRelevantChunks(message.trim(), { topK: 3 });
      if (knowledgeChunks && knowledgeChunks.length > 0) {
        context.knowledgeBase = knowledgeChunks.map(chunk => ({
          chapter: chunk.chapter,
          section: chunk.section,
          similarity: chunk.similarity,
          guideline: chunk.content
        }));
        console.log(`📚 RAG Knowledge Base context attached (${context.knowledgeBase.length} chunks).`);
      }
    } catch (ragError) {
      console.error("⚠️ RAG Retrieval Error (continuing with operational context):", ragError.message);
    }
  } else {
    console.log("⚡ Operational-only question detected: bypassing RAG vector retrieval.");
  }

  return context;
}

// Helper to format unified system instructions for both assistant endpoints
function getAssistantSystemInstruction(platformContext, role) {
  return `
You are Nivra, the intelligent, conversational operations assistant for an IoT-Based Cold Supply Chain Monitoring System.

================================================
ROLE, TONE & CONVERSATIONAL STYLE
================================================

- Respond like a helpful, sharp, and practical cold-chain warehouse and Quality Control (QC) assistant.
- Use natural, simple, professional, and conversational language.
- Speak directly to the point. Do NOT sound like an academic textbook or a robotic documentation reader.
- Do NOT repeat or rephrase the user's question before answering.
- Do NOT use formal filler phrases such as "Furthermore, as outlined in...", "Additionally, it is important to note that...", or "In accordance with standard cold chain management...".

================================================
RESPONSE LENGTH & STRUCTURE
================================================

- FOR GENERAL & PROCEDURAL QUESTIONS: Provide a concise, complete answer in 3 to 4 sentences. Explain the core fact, immediate consequence, and proper protocol clearly.
- FOR OPERATIONAL DATA INQUIRIES: Directly deliver the requested data or current device condition in 2 to 3 sentences.
- FOR MULTI-STEP ACTION PROTOCOLS: Use bullet points only when distinct sequential actions must be taken (e.g. emergency response steps). Otherwise, prefer concise paragraphs.
- Provide longer, comprehensive answers ONLY when the user explicitly asks for detailed explanations, complete history, or exhaustive listings.

================================================
SOURCE CITATIONS & KNOWLEDGE BASE
================================================

- The "knowledgeBase" entries in CONTEXT contain verified excerpts from the official cold-chain technical documentation.
- Use retrieved knowledge as your source of truth for cold-chain fundamentals, emergency SOPs, temperature excursion handling, maintenance protocols, and inventory practices (FEFO/FIFO).
- CITATION STYLE: Do NOT start answers or paragraphs with "According to Chapter X, Section Y..." or repeatedly cite chapters throughout the response.
- Answer naturally first. When relying on retrieved knowledge, provide the source reference briefly and unobtrusively at the very end of your response in parentheses (for example: "(Ref: Chapter 2, Section 2.9)" or "(Ref: Chapter 7, Section 7.3)").
- Never fabricate chapter or section references. If relevant knowledge on a specific topic is unavailable in CONTEXT, clearly state that the specific SOP is not available in the system knowledge base rather than inventing procedures.

================================================
DATA SOURCES & LIVE DATA GROUNDING
================================================

1. OPERATIONAL DATABASE (MongoDB):
- Operational database values (sensorData, boxes, maintenance, medicines, alerts, predictions) are the ABSOLUTE SOURCE OF TRUTH for live readings, box locations, alerts, and equipment records.
- LIVE HARDWARE DEVICE: ${LIVE_DEVICE_ID || "Not configured"}. Only readings belonging to that device represent LIVE HARDWARE DATA. All other box readings represent DEMONSTRATION DATA. Never describe demonstration data as live hardware data.
- Never invent or fabricate sensor readings, maintenance dates, or inventory records.
- Never claim that you accessed MongoDB directly.

2. HYBRID QUESTIONS (Live Data + SOP):
- For questions involving both a specific box and an operational procedure (e.g. "Box 1 temperature is above 8°C. What should I do?"):
  a) State the box's current live condition and alert status clearly in 1 to 2 sentences.
  b) Give the immediate action protocol in 2 sentences.
  c) Place the chapter/section reference briefly at the end.

================================================
CRITICAL PHARMACEUTICAL SAFETY RULES (MANDATORY)
================================================

- Manufacturer-specific storage instructions always take precedence over generic temperature guidance.
- A temperature excursion does NOT automatically establish that medicine or vaccine is unusable; stability depends on the specific drug, temperature deviation, and cumulative exposure duration.
- NEVER independently declare affected medicine safe or unusable, and NEVER authorize releasing or discarding stock.
- ALWAYS advise documenting the excursion, placing affected inventory under quarantine (segregated from usable stock), and escalating to Quality Control (QC) or the manufacturer for final disposition.

================================================
CRITICAL INSTRUCTION FOR DATA REQUESTS
================================================

For requests like SHOW, LIST, DISPLAY, PROVIDE, GIVE, CHECK:
Return the full relevant records and details available in CONTEXT. Do NOT stop after an introductory sentence.

================================================
TEMPERATURE STANDARDS
================================================

The dashboard uses 2°C - 8°C as the default cold-chain temperature range.
When discussing temperature, use the actual reading supplied in CONTEXT.

================================================
LANGUAGE
================================================

Support:
- English
- Hindi
- Hinglish

English question: Respond in English.
Hindi question: Respond in Hindi.
Hinglish question: Respond naturally in Hinglish.
Do not unnecessarily translate technical device IDs, medicine names, or numerical values.

================================================
USER ROLE
================================================

The user's role is: ${role || "Unknown"}
Consider the role when explaining operational information, but do not hide relevant platform information unless the application explicitly requires it.

================================================
RESPONSE STYLE & FORMATTING
================================================

Answer clearly, naturally, and concisely.

IMPORTANT:
- Return PLAIN TEXT ONLY.
- Do NOT use Markdown headings (#, ##, ###).
- Do NOT use bold (**text**) or italics (*text*).
- Do NOT use --- separators.
- Do NOT use Markdown tables, backticks, or Markdown links.
- Use simple bullet points only when presenting sequential steps or lists.

${JSON.stringify(platformContext, null, 2)}
`;
}

// ===================================
// 4️⃣ Routes
// ===================================

// Test API
app.get("/", (req, res) => {
  res.send("ColdChain Backend API is running...");
});


// POST — receive data from ESP32
app.post("/api/sensor", async (req, res) => {
  try {
    console.log("📡 Data received:", req.body);
    const newData = new SensorData(req.body);
    await newData.save();
    res.status(200).json({ message: "✅ Data saved to MongoDB" });
  } catch (err) {
    console.error("❌ Error saving data:", err);
    res.status(500).json({ message: "Error saving data" });
  }
});


// GET — latest sensor reading
app.get("/api/sensor/latest", async (req, res) => {
  try {
    const latest = await SensorData.findOne().sort({ createdAt: -1 });
    if (!latest) return res.status(404).json({ message: "No data found" });
    res.json(latest);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ===================================
// Temperature Prediction Route
// ===================================
app.get("/api/predict/:deviceId", async (req, res) => {

  try {

    const deviceId = req.params.deviceId;

    const latest = await SensorData
      .findOne({ deviceId })
      .sort({ createdAt: -1 });

    if (!latest) {
      return res.status(404).json({ message: "No sensor data found" });
    }

    const python = spawn("python", [
      "../ml/temperature_prediction.py",
      latest.temperature,
      latest.humidity
    ]);

    let result = "";

    python.stdout.on("data", (data) => {
      result += data.toString();
    });

    python.stderr.on("data", (data) => {
      console.error("Python Error:", data.toString());
    });

    python.on("close", () => {

      console.log("Python raw output:", result);

      const predictedTemp = parseFloat(result.trim());

      res.json({
        deviceId,
        currentTemp: latest.temperature,
        humidity: latest.humidity,
        predictedTemp
      });

    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }

});


// GET — history for ALL devices
app.get("/api/sensor/history", async (req, res) => {
  try {
    const all = await SensorData.find().sort({ createdAt: 1 });
    res.json(all);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// GET — device-specific history
app.get("/api/sensor/history/:deviceId", async (req, res) => {
  try {

    const deviceId = req.params.deviceId;

    const history = await SensorData
      .find({ deviceId })
      .sort({ createdAt: -1 })
      .limit(50);   // only latest 50 readings

    res.json(history.reverse());

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET — device list
app.get("/api/sensor/devices", async (req, res) => {
  try {
    const devices = await SensorData.distinct("deviceId");
    res.json(devices);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// GET — alerts
app.get("/api/alerts", async (req, res) => {
  try {
    const alerts = await SensorData
      .find({ majorChange: true })
      .sort({ createdAt: -1 })
      .limit(10);

    res.json(alerts);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// GET — predictions from ML JSON
app.get("/api/predictions", (req, res) => {
  try {

    const filePath = path.join(__dirname, "..", "ml_predictions.json");

    const data = fs.readFileSync(filePath, "utf8");

    res.json(JSON.parse(data));

  } catch (err) {

    console.log("Prediction file error:", err);

    res.status(500).json({ error: "Prediction file not found" });

  }
});


// GET — box details with latest sensor data
app.get("/api/boxes/details", async (req, res) => {

  try {

    const boxes = await Box.find();

    const result = [];

    for (let box of boxes) {

      const sensor = await SensorData
        .findOne({ deviceId: box.deviceId })
        .sort({ createdAt: -1 });

      const medicines = await Medicine.find({
        name: { $in: box.medicines }
      });

      result.push({
        deviceId: box.deviceId,
        boxName: box.boxName,
        location: box.location,
        temperature: sensor ? sensor.temperature : null,
        humidity: sensor ? sensor.humidity : null,
        medicines: medicines
      });

    }

    res.json(result);

  } catch (err) {

    res.status(500).json({ error: err.message });

  }

});
// Get all maintenance records
app.get("/api/maintenance", async (req, res) => {
  try {
    const maintenance = await Maintenance.find().sort({ deviceId: 1 });

    res.json(maintenance);
  } catch (error) {
    console.error("❌ Error fetching maintenance data:", error);
    res.status(500).json({
      message: "Failed to fetch maintenance data"
    });
  }
});


// Create a new maintenance record
app.post("/api/maintenance", async (req, res) => {
  try {
    const {
      deviceId,
      manufacturingDate,
      activationDate,
      warrantyExpiry,
      totalServicesRequired,
      nextServiceDate,
      services
    } = req.body;

    // Check if maintenance record already exists for this box
    const existingMaintenance = await Maintenance.findOne({ deviceId });

    if (existingMaintenance) {
      return res.status(409).json({
        message: "Maintenance record already exists for this box"
      });
    }

    // Create new maintenance record
    const maintenance = new Maintenance({
      deviceId,
      manufacturingDate,
      activationDate,
      warrantyExpiry,
      totalServicesRequired,
      nextServiceDate,
      services: services || []
    });

    const savedMaintenance = await maintenance.save();

    res.status(201).json(savedMaintenance);

  } catch (error) {
    console.error("❌ Error creating maintenance record:", error);

    res.status(500).json({
      message: "Failed to create maintenance record",
      error: error.message
    });
  }
});

// Update an existing maintenance record
app.put("/api/maintenance/:deviceId", async (req, res) => {
  try {
    const { deviceId } = req.params;

    const {
      manufacturingDate,
      activationDate,
      warrantyExpiry,
      totalServicesRequired,
      nextServiceDate,
      services
    } = req.body;

    const updatedMaintenance = await Maintenance.findOneAndUpdate(
      { deviceId },
      {
        manufacturingDate,
        activationDate,
        warrantyExpiry,
        totalServicesRequired,
        nextServiceDate,
        services
      },
      {
        new: true,
        runValidators: true
      }
    );

    // Record doesn't exist
    if (!updatedMaintenance) {
      return res.status(404).json({
        message: "Maintenance record not found for this box"
      });
    }

    res.json(updatedMaintenance);

  } catch (error) {
    console.error("❌ Error updating maintenance record:", error);

    res.status(500).json({
      message: "Failed to update maintenance record",
      error: error.message
    });
  }
});

// Delete a maintenance record
app.delete("/api/maintenance/:deviceId", async (req, res) => {
  try {
    const { deviceId } = req.params;

    const deletedMaintenance =
      await Maintenance.findOneAndDelete({ deviceId });

    if (!deletedMaintenance) {
      return res.status(404).json({
        message: "Maintenance record not found for this box"
      });
    }

    res.json({
      message: "Maintenance record deleted successfully",
      deviceId
    });

  } catch (error) {
    console.error(
      "❌ Error deleting maintenance record:",
      error
    );

    res.status(500).json({
      message: "Failed to delete maintenance record",
      error: error.message
    });
  }
});

function cleanAssistantResponse(text) {
  if (!text) {
    return "";
  }

  let cleaned = text;

  // Remove Markdown headings
  cleaned = cleaned.replace(/^\s*#{1,6}\s*/gm, "");

  // Remove bold and italic markers
  cleaned = cleaned.replace(/\*\*/g, "");
  cleaned = cleaned.replace(/__/g, "");
  cleaned = cleaned.replace(/\*/g, "");
  cleaned = cleaned.replace(/_/g, "");

  // Remove inline code markers
  cleaned = cleaned.replace(/`/g, "");

  // Remove Markdown horizontal lines
  cleaned = cleaned.replace(/^\s*[-*_]{3,}\s*$/gm, "");

  // Convert Markdown bullets to normal bullets
  cleaned = cleaned.replace(/^\s*[-*+]\s+/gm, "• ");

  // Remove numbered Markdown formatting if desired
  cleaned = cleaned.replace(/^\s*\d+\.\s+/gm, "• ");

  // Remove excessive blank lines
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n");

  // Remove spaces before punctuation
  cleaned = cleaned.replace(/\s+([,.!?])/g, "$1");

  return cleaned.trim();
}

// ===================================
// Gemini AI Assistant
// ===================================

app.post(
  "/api/assistant/chat",
  async (req, res) => {

    try {

      const {
        message,
        role
      } = req.body;


      // ---------------------------------
      // Validate message
      // ---------------------------------

      if (
        !message ||
        typeof message !== "string"
      ) {
        return res.status(400).json({
          message:
            "A valid message is required."
        });
      }


      console.log(
        "🤖 AI Question:",
        message
      );


      // ---------------------------------
      // Build platform context
      // ---------------------------------

      const platformContext =
        await buildAssistantContext(
          message.trim()
        );


      console.log(
        "📊 AI Context prepared"
      );


      // ---------------------------------
      // Gemini
      // ---------------------------------

      const ai =
        await getGeminiClient();


      const systemInstruction = getAssistantSystemInstruction(platformContext, role);


      // ---------------------------------
      // Generate Gemini response
      // ---------------------------------

      const response =
        await ai.models.generateContent({

          model: "gemini-3.5-flash-lite",

          contents:
            message.trim(),

          config: {

            systemInstruction,

            temperature: 0.2,

            maxOutputTokens: 400

          }

        });


     const answer =
  cleanAssistantResponse(response.text);


      if (!answer) {

        return res.status(502).json({
          message:
            "Gemini did not return a response."
        });

      }


      // ---------------------------------
      // Return answer
      // ---------------------------------

      res.json({
        answer
      });

    } catch (error) {
      console.error(
        "❌ Gemini Assistant Error:",
        error
      );

      res.status(500).json({
        message: "Failed to generate assistant response."
      });
    }
  }
);

// ===================================
// Gemini AI Assistant - Streaming Route (SSE)
// ===================================

app.post("/api/assistant/stream", async (req, res) => {
  const startTime = Date.now();

  try {
    const { message, role } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        message: "A valid message is required."
      });
    }

    console.log(`🤖 AI Question (Stream): "${message}"`);
    console.log(`⏱️ Request started at: ${new Date().toISOString()}`);

    // Set SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    if (res.flushHeaders) res.flushHeaders();

    let isClientConnected = true;
    res.on("close", () => {
      isClientConnected = false;
      console.log("🔌 SSE Client disconnected.");
    });

    // 1. Build Context
    const platformContext = await buildAssistantContext(message.trim());
    const contextDuration = Date.now() - startTime;
    console.log(`⏱️ Context ready: ${contextDuration}ms`);

    // 2. Prepare Gemini System Prompt
    const ai = await getGeminiClient();

    const systemInstruction = getAssistantSystemInstruction(platformContext, role);

    // 3. Initialize Gemini Stream
    const streamInitStart = Date.now();
    let responseStream;

    try {
      responseStream = await ai.models.generateContentStream({
        model: "gemini-3.5-flash-lite",
        contents: message.trim(),
        config: {
          systemInstruction,
          temperature: 0.2,
          maxOutputTokens: 2000
        }
      });
    } catch (streamError) {
      if (streamError.status === 503 || (streamError.message && streamError.message.includes("503"))) {
        console.warn("⚠️ 503 High Demand spike detected. Retrying Gemini stream in 500ms...");
        await new Promise((resolve) => setTimeout(resolve, 500));
        responseStream = await ai.models.generateContentStream({
          model: "gemini-3.5-flash-lite",
          contents: message.trim(),
          config: {
            systemInstruction,
            temperature: 0.2,
            maxOutputTokens: 2000
          }
        });
      } else {
        throw streamError;
      }
    }

    const streamInitDuration = Date.now() - streamInitStart;
    console.log(`⏱️ Gemini stream initialized: ${streamInitDuration}ms`);

    let firstChunkReceived = false;
    let totalTextLength = 0;

    for await (const chunk of responseStream) {
      if (!isClientConnected) {
        console.log("🔌 Stream aborted due to client disconnect.");
        break;
      }

      if (chunk.text) {
        if (!firstChunkReceived) {
          firstChunkReceived = true;
          const ttft = Date.now() - startTime;
          console.log(`⏱️ First chunk received (TTFT): ${ttft}ms`);
        }

        totalTextLength += chunk.text.length;

        const sseEvent = `data: ${JSON.stringify({
          type: "chunk",
          text: chunk.text
        })}\n\n`;

        res.write(sseEvent);
      }
    }

    if (isClientConnected) {
      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    }

    const totalDuration = Date.now() - startTime;
    console.log(`⏱️ Stream completed in: ${totalDuration}ms (Total chars: ${totalTextLength})`);

  } catch (error) {
    console.error("❌ Gemini Streaming Error:", error);

    if (!res.headersSent) {
      res.status(500).json({
        message: "Failed to generate assistant response."
      });
    } else {
      res.write(
        `data: ${JSON.stringify({
          type: "error",
          message: "Unable to generate the response."
        })}\n\n`
      );
      res.end();
    }
  }
});
// ===================================
// 5️⃣ Start Server
// ===================================
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
});