# IoT-Based Cold Supply Chain Monitoring System

A real-time IoT-based monitoring system designed to track and maintain the environmental conditions of temperature-sensitive medicines such as vaccines, insulin, blood plasma, and other biopharmaceutical products.

The system continuously monitors **temperature and humidity**, stores sensor data in the cloud, provides a real-time monitoring dashboard, predicts future temperature conditions using machine learning, and provides alerts when temperature conditions move outside the safe range.

---

## Features

*  Real-time temperature monitoring
*  Real-time humidity monitoring
*  Live monitoring dashboard
*  Cloud-based sensor data storage using MongoDB
*  Machine Learning-based temperature prediction
*  Up to 30-minute temperature forecasting
*  Temperature risk detection
*  RFID-based access control
*  Maintenance management for storage boxes
*  AI-powered assistant for monitoring and maintenance queries
*  Voice input using Web Speech API
*  English, Hindi, and Hinglish assistant support
*  Real-time communication between IoT devices and backend

---

##  System Architecture

```text
                 ┌──────────────────┐
                 │   Cold Storage   │
                 │      Box         │
                 └────────┬─────────┘
                          │
                          ▼
                    ┌───────────┐
                    │  DHT22    │
                    │  Sensor   │
                    └─────┬─────┘
                          │
                          ▼
                    ┌───────────┐
                    │   ESP32   │
                    └─────┬─────┘
                          │
                    Sensor Data
                          │
                          ▼
                ┌───────────────────┐
                │ Node.js + Express │
                │     Backend       │
                └───────┬───────────┘
                        │
          ┌─────────────┼──────────────┐
          ▼             ▼              ▼
   ┌────────────┐ ┌────────────┐ ┌──────────────┐
   │  MongoDB   │ │  React     │ │ Python ML    │
   │   Cloud    │ │ Dashboard  │ │ Prediction   │
   └────────────┘ └────────────┘ └──────┬───────┘
                                        │
                                        ▼
                                30-Min Forecast
                                        │
                                        ▼
                                  Risk Detection
```

---

## 🌡️ Monitoring

The system monitors the environmental conditions inside cold-storage boxes.

The recommended temperature range for the monitored medicines is:

```text
Safe Temperature Range
        2°C ───────────── 8°C
```

If the temperature is predicted to move outside this range, the system identifies the condition as a potential risk.

---

## 🔌 IoT Data Flow

The sensor pipeline works as follows:

```text
DHT22
  ↓
ESP32
  ↓
Network
  ↓
Node.js / Express
  ↓
MongoDB Cloud
  ↓
React Dashboard
```

The ESP32 collects sensor readings and sends the data to the backend. The backend processes the incoming data and stores the readings in MongoDB for historical monitoring and analysis.

---

## 🤖 Machine Learning Prediction

The project includes a machine-learning component for predicting future temperature conditions.

### Model

A **Random Forest Regressor** is used for temperature prediction.

### Input Features

The prediction model uses:

* `time_index`
* `humidity`
* `temperature`

### Output

The model predicts future temperature values.

The system generates predictions at **5-minute intervals for up to 30 minutes**.

```text
Current Sensor Data
       ↓
Temperature
Humidity
Time Index
       ↓
Random Forest Model
       ↓
Future Temperature
       ↓
30-Minute Forecast
       ↓
Risk Detection
```

### Risk Detection

A temperature prediction is considered risky when:

```text
Predicted Temperature > 8°C
OR
Predicted Temperature < 2°C
```

---

## 📊 Dashboard

The React-based dashboard provides real-time visibility into the cold-storage environment.

The dashboard can display:

* Current temperature
* Humidity
* Historical sensor readings
* Temperature predictions
* Risk status
* Storage box information
* Maintenance information

---

## 🛠️ Maintenance Management

The system includes a maintenance module for managing cold-storage boxes.

Maintenance information includes:

* Device ID
* Manufacturing date
* Activation date
* Warranty information
* Services completed
* Services remaining
* Last service date
* Next service date
* Maintenance cost
* Technician information
* Remarks

The maintenance module supports different access levels, with QC/Admin users able to manage maintenance records while operators can view the information.

---

## 🔐 RFID Access Control

RFID-based access control is included to help monitor access to storage boxes.

The system can associate access events with the corresponding storage box and support monitoring of unauthorized or unexpected access.

---

## 🤖 AI Assistant

The system includes an AI assistant powered by **Google Gemini**.

The assistant can answer questions using relevant information collected from the system.

### Architecture

```text
User
 ↓
React AI Assistant
 ↓
Node.js / Express
 ↓
Context Builder
 ↓
MongoDB + Prediction Data
 ↓
Gemini
 ↓
Streaming Response
 ↓
React UI
```

The backend builds relevant context from sources such as:

* Sensor readings
* Temperature history
* Storage box information
* Medicine information
* Maintenance records
* ML prediction results

The context is then provided to the Gemini model to generate a response.

---

## 🎙️ Voice Assistant

The frontend uses the **Web Speech API** to support voice input.

```text
User speaks
    ↓
Web Speech API
    ↓
Speech → Text
    ↓
AI Assistant
    ↓
Gemini
    ↓
Response
```

The assistant is designed to support:

* English
* Hindi
* Hinglish

---

## 🧰 Technology Stack

### Frontend

* React.js
* React Router
* CSS3
* Chart.js / Recharts

### Backend

* Node.js
* Express.js
* REST APIs
* Server-Sent Events (SSE)

### Database

* MongoDB
* Mongoose
* MongoDB Cloud

### IoT Hardware

* ESP32
* DHT22
* RFID
* GPS

### Machine Learning

* Python 3
* Pandas
* NumPy
* Scikit-learn
* Random Forest Regressor

### AI

* Google Gemini
* `@google/genai`
* Web Speech API

---

## 📁 Project Structure

```text
coldchain-dashboard/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   │
│   └── package.json
│
├── models/
│   └── Maintenance.js
│
├── routes/
│   └── ...
│
├── temperature_prediction.py
├── training_dataset.csv
├── synthetic_sensor_data.csv
├── server.js
├── package.json
├── .env
└── README.md
```

---

## ⚙️ Installation

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd coldchain-dashboard
```

### 2. Install dependencies

```bash
npm install
```

If the frontend is maintained separately:

```bash
cd frontend
npm install
```

---

## 🔑 Environment Variables

Create a `.env` file in the backend directory.

Example:

```env
MONGODB_URI=<your_mongodb_connection_string>
GEMINI_API_KEY=<your_gemini_api_key>
PORT=5000
```

> Never commit API keys, database credentials, or other secrets to GitHub.

---

## ▶️ Running the Application

### Start the backend

```bash
node server.js
```

or during development:

```bash
npx nodemon server.js
```

###
