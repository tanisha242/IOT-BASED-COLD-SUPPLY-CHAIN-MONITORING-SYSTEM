#define TINY_GSM_MODEM_SIM800

#include <SPI.h>
#include <MFRC522.h>
#include <DHTesp.h>
#include <WiFi.h>
#include <WebServer.h>
#include <TinyGsmClient.h>
#include <HTTPClient.h>

String BOT_TOKEN = "YOUR_TELEGRAM_BOT_TOKEN";
String CHAT_ID = "YOUR_TELEGRAM_CHAT_ID";

float lastSentTemp = -1000;
float MAJOR_CHANGE_THRESHOLD = 0.5;

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

const char* API_URL = "http://<YOUR_BACKEND_IP>:5000/api/sensor";

const char* DEVICE_ID = "BOX-LKO-01";
const char* BOX_NAME = "Vaccine Freezer #1";
const char* LOCATION = "Lucknow Depot";

const char* DRIVER_NUMBER = "+91XXXXXXXXXX";
const char* QC_NUMBER = "+91XXXXXXXXXX";

#define TEMP_MAX 8.0
#define TEMP_MIN 2.0

float currentTemp = 0.0;
float currentHumid = 0.0;

long lastTempReadTime = 0;
const long tempReadInterval = 10000;

unsigned long lastSMS = 0;
const long SMS_INTERVAL = 300000; // 5 minutes

unsigned long lastTelegram = 0;
const long TELEGRAM_INTERVAL = 300000; // 5 minutes

#define SS_PIN 5
#define RFID_RST_PIN 15
MFRC522 mfrc522(SS_PIN, RFID_RST_PIN);

byte authorizedUID[] = {0x71, 0x06, 0x5E, 0x17};
bool accessGranted = false;

#define DHTPIN 14
DHTesp dht;

HardwareSerial sim800lSerial(2);
TinyGsm modem(sim800lSerial);

WebServer server(80);

void checkRFID();
bool compareUIDs(byte*, byte*);
void readAndStoreTemperature();
void testServerReachability();

void sendSMS(String message) {
  Serial.println("📩 Sending SMS...");
  modem.sendSMS(DRIVER_NUMBER, message);
  delay(3000);
  modem.sendSMS(QC_NUMBER, message);
  delay(3000);
  Serial.println("✅ SMS Sent!");
}

void sendTelegram(String message) {
  HTTPClient http;
  message.replace(" ", "%20");
  message.replace("\n", "%0A");
  String url = "https://api.telegram.org/bot" + BOT_TOKEN + "/sendMessage";
  http.begin(url);
  http.addHeader("Content-Type", "application/x-www-form-urlencoded");
  String postData = "chat_id=" + CHAT_ID + "&text=" + message;
  int httpCode = http.POST(postData);
  Serial.print("Telegram Response: ");
  Serial.println(httpCode);
  http.end();
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n=== ESP32 COLD CHAIN SYSTEM STARTING ===");

  sim800lSerial.begin(9600, SERIAL_8N1, 16, 17);
  delay(2000);
  modem.init();

  Serial.print("Connecting to WiFi: ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(400);
  }

  Serial.println("\nWiFi Connected!");
  Serial.print("ESP32 Local IP: ");
  Serial.println(WiFi.localIP());

  dht.setup(DHTPIN, DHTesp::DHT22);
  SPI.begin();
  mfrc522.PCD_Init();
  server.begin();
}

// ================= LOOP =================
void loop() {
  server.handleClient();
  if (!accessGranted) {
    checkRFID();
  } else {
    readAndStoreTemperature();
  }
}

// ================= MAIN LOGIC =================
void readAndStoreTemperature() {
  if (millis() - lastTempReadTime < tempReadInterval) return;
  lastTempReadTime = millis();

  TempAndHumidity data = dht.getTempAndHumidity();
  if (dht.getStatus() != 0) {
    Serial.println("DHT read failed!");
    return;
  }

  currentTemp = data.temperature;
  currentHumid = data.humidity;
  bool alertCondition = (currentTemp > TEMP_MAX || currentTemp < TEMP_MIN);

  bool majorChange = false;
  if (lastSentTemp != -1000) {
    float diff = abs(currentTemp - lastSentTemp);
    if (diff >= MAJOR_CHANGE_THRESHOLD) {
      majorChange = true;
      Serial.println("🚨 MAJOR TEMPERATURE CHANGE DETECTED!");
    }
  }

  if (alertCondition) {
    Serial.println("🚨 COLD CHAIN VIOLATION DETECTED!");
    String msg = "🚨 ALERT!\n";
    msg += "Device: " + String(DEVICE_ID) + "\n";
    msg += "Temp: " + String(currentTemp) + "C\n";
    msg += "Humidity: " + String(currentHumid) + "%\n";
    msg += "Location: " + String(LOCATION);

    if (millis() - lastSMS > SMS_INTERVAL) {
      lastSMS = millis();
      sendSMS(msg);
    }
    if (millis() - lastTelegram > TELEGRAM_INTERVAL) {
      lastTelegram = millis();
      sendTelegram(msg);
    }
  }

  lastSentTemp = currentTemp;

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("❌ WiFi disconnected!");
    return;
  }

  WiFiClient client;
  HTTPClient http;

  if (!http.begin(client, API_URL)) {
    Serial.println("❌ http.begin() FAILED");
    return;
  }

  http.addHeader("Content-Type", "application/json");

  String jsonData =
    "{\"deviceId\":\"" + String(DEVICE_ID) + "\"," +
    "\"boxName\":\"" + String(BOX_NAME) + "\"," +
    "\"location\":\"" + String(LOCATION) + "\"," +
    "\"temperature\":" + String(currentTemp) + "," +
    "\"humidity\":" + String(currentHumid) + "," +
    "\"alert\":" + (alertCondition ? "true" : "false") + "," +
    "\"majorChange\":" + (majorChange ? "true" : "false") +
    "}";

  int httpCode = http.POST(jsonData);
  Serial.print("HTTP Response Code: ");
  Serial.println(httpCode);
  http.end();
}

// ================= RFID =================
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

// ================= UID =================
bool compareUIDs(byte* a, byte* b) {
  for (int i = 0; i < 4; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}
