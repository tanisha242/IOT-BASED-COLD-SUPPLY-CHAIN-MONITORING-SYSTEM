import React, { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./AIAssistant.css";

const NivraLogo = ({ small = false, size }) => {
  const dim = size || (small ? 24 : 48);
  return (
    <svg
      className={`nivra-logo-svg ${small ? "nivra-logo-small" : ""}`}
      width={dim}
      height={dim}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="nivraRibbonGrad1" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#173B5D" />
          <stop offset="60%" stopColor="#286FA8" />
          <stop offset="100%" stopColor="#6FA8D6" />
        </linearGradient>
        <linearGradient id="nivraRibbonGrad2" x1="50" y1="12" x2="16" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6FA8D6" />
          <stop offset="75%" stopColor="#C8A96B" />
        </linearGradient>
      </defs>

      {/* Abstract Ribbon Flowing N */}
      <path
        d="M 16 48 C 16 32, 18 18, 22 14 C 26 10, 30 14, 32 18 L 41 42 C 43 46, 46 48, 49 43 V 18"
        stroke="url(#nivraRibbonGrad1)"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Harmonizing interior ribbon curve creating depth */}
      <path
        d="M 21 15 C 28 20, 36 31, 43 42"
        stroke="url(#nivraRibbonGrad2)"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Modern tech nodes */}
      <circle cx="16" cy="48" r="2.5" fill="#173B5D" />
      <circle cx="49" cy="18" r="2.5" fill="#6FA8D6" />
      <circle cx="32" cy="18" r="1.8" fill="#C8A96B" />
    </svg>
  );
};

const MicIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="26"
    height="26"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-mic-svg"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="22" />
    <line x1="8" y1="22" x2="16" y2="22" />
  </svg>
);

const ThermometerIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-action-icon"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M14 14.76V5a2 2 0 0 0-4 0v9.76a4 4 0 1 0 4 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
  </svg>
);

const AlertIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-action-icon"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const BoxIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-action-icon"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

const MaintenanceIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-action-icon"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
);

const SendIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-send-icon"
    xmlns="http://www.w3.org/2000/svg"
  >
    <line x1="4" y1="12" x2="20" y2="12" />
    <polyline points="14 6 20 12 14 18" />
  </svg>
);

const GlobeIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-globe-icon"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="12" cy="12" r="9" />
    <line x1="3.6" y1="9" x2="20.4" y2="9" />
    <line x1="3.6" y1="15" x2="20.4" y2="15" />
    <path d="M11.5 3a17 17 0 0 0 0 18" />
    <path d="M12.5 3a17 17 0 0 1 0 18" />
  </svg>
);

const CloseIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-close-icon"
    xmlns="http://www.w3.org/2000/svg"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const WaveformIcon = ({ size = 14 }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nivra-waveform-icon"
    xmlns="http://www.w3.org/2000/svg"
  >
    <line x1="6" y1="8" x2="6" y2="16" />
    <line x1="12" y1="4" x2="12" y2="20" />
    <line x1="18" y1="9" x2="18" y2="15" />
  </svg>
);

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function AIAssistant() {
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState("en-IN");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const recognitionRef = useRef(null);
  const abortControllerRef = useRef(null);

  const userRole = localStorage.getItem("userRole");

  // Don't show assistant on authentication pages
  if (
    !userRole ||
    location.pathname === "/" ||
    location.pathname === "/login" ||
    location.pathname === "/signup"
  ) {
    return null;
  }

  // =====================================================
  // SPEECH RECOGNITION
  // =====================================================

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Speech recognition is not supported in this browser. Please use Google Chrome."
      );
      return;
    }

    if (listening) {
      return;
    }

    const recognition = new SpeechRecognition();

    if (language === "hi-IN") {
      recognition.lang = "hi-IN";
    } else {
      recognition.lang = "en-IN";
    }

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setTranscript("");
    };

    recognition.onresult = (event) => {
      let text = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        text += event.results[i][0].transcript;
      }

      setTranscript(text.trim());
    };

    recognition.onerror = (event) => {
      console.error(
        "Speech recognition error:",
        event.error
      );

      setListening(false);

      if (event.error === "not-allowed") {
        alert(
          "Microphone permission was denied. Please allow microphone access and try again."
        );
      }

      if (event.error === "audio-capture") {
        alert(
          "No microphone was detected. Please check your microphone."
        );
      }
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (error) {
      console.error(
        "Could not start speech recognition:",
        error
      );

      setListening(false);
      recognitionRef.current = null;
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    setListening(false);
  };

  const handleMicClick = () => {
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // =====================================================
  // PANEL CONTROLS
  // =====================================================

  const handleClose = () => {
    if (listening) {
      stopListening();
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setOpen(false);
  };

  const handleQuickAction = (text) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setTranscript(text);
    setAnswer("");
  };

  const clearTranscript = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setTranscript("");
    setAnswer("");
  };

  const handleLanguageChange = (event) => {
    if (listening) {
      stopListening();
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setLanguage(event.target.value);
    setTranscript("");
    setAnswer("");
  };

  // =====================================================
  // SEND TO GEMINI (SSE STREAMING)
  // =====================================================

  const sendMessage = async () => {
    if (!transcript.trim() || loading) {
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setLoading(true);
      setAnswer("");

      const response = await fetch(
        "http://localhost:5000/api/assistant/stream",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: transcript.trim(),
            role: userRole,
          }),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || "Failed to get AI response"
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          const line = part.trim();
          if (!line) continue;

          if (line.startsWith("data:")) {
            const jsonStr = line.substring(5).trim();
            if (!jsonStr) continue;

            try {
              const eventData = JSON.parse(jsonStr);

              if (eventData.type === "chunk" && eventData.text) {
                setAnswer((prev) => prev + eventData.text);
              } else if (eventData.type === "done") {
                setLoading(false);
              } else if (eventData.type === "error") {
                setAnswer(
                  (prev) =>
                    prev ||
                    eventData.message ||
                    "Sorry, I could not connect to Nivra right now."
                );
                setLoading(false);
              }
            } catch (jsonErr) {
              console.error("Error parsing SSE event:", jsonErr, jsonStr);
            }
          }
        }
      }
    } catch (error) {
      if (error.name === "AbortError") {
        console.log("Stream request aborted by user.");
        return;
      }

      console.error("Assistant streaming error:", error);

      setAnswer((prev) =>
        prev
          ? prev + "\n[Connection interrupted]"
          : "Sorry, I could not connect to Nivra right now."
      );
    } finally {
      setLoading(false);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <>
      {/* =================================================
          FLOATING NIVRA BUTTON
      ================================================= */}

      {!open && (
        <button
          className="ai-copilot-floating-button"
          onClick={() => setOpen(true)}
          type="button"
          aria-label="Open Nivra"
        >
          <span className="ai-copilot-floating-orb">
            <NivraLogo small size={24} />
          </span>

          <span className="ai-copilot-floating-content">
            <span className="ai-copilot-floating-name">
              Nivra
            </span>

            <span className="ai-copilot-floating-status">
              AI Copilot
            </span>
          </span>
        </button>
      )}

      {/* =================================================
          OVERLAY
      ================================================= */}

      {open && (
        <div
          className="ai-copilot-overlay"
          onClick={handleClose}
        />
      )}

      {/* =================================================
          MAIN PANEL
      ================================================= */}

      {open && (
        <section className="ai-copilot-panel">

          {/* Minimal background flow lines */}
          <div className="nivra-flow-bg">
            <svg viewBox="0 0 800 600" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M-50 150 C 150 80, 400 280, 850 120"
                stroke="#EAF3F9"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              <path
                d="M-100 450 C 250 520, 500 320, 900 480"
                stroke="rgba(111, 168, 214, 0.15)"
                strokeWidth="2.5"
              />
            </svg>
          </div>

          {/* =================================================
              HEADER
          ================================================= */}

          <div className="ai-copilot-header">

            <div className="ai-copilot-header-left">

              <div className="ai-copilot-logo">
                <NivraLogo size={40} />
              </div>

              <div className="ai-copilot-header-info">

                <div className="ai-copilot-title">
                  Nivra
                </div>

                <div className="ai-copilot-subtitle">
                  Cold Chain Intelligence
                </div>

                <div className="ai-copilot-status">
                  <span className="ai-copilot-status-dot"></span>
                  <span>
                    Online
                  </span>
                  <span className="ai-copilot-status-divider">
                    |
                  </span>
                  <span>
                    Ready to assist
                  </span>
                </div>

              </div>

            </div>

            <button
              className="ai-copilot-close"
              onClick={handleClose}
              type="button"
              aria-label="Close Nivra"
            >
              <CloseIcon />
            </button>

          </div>

          {/* =================================================
              CONTENT
          ================================================= */}

          <div className="ai-copilot-content">

            {/* =================================================
                WELCOME
            ================================================= */}

            <div className="ai-copilot-welcome">

              <div className="ai-copilot-welcome-orb">
                <NivraLogo size={64} />
              </div>

              <div className="ai-copilot-welcome-text">

                <h3 className="nivra-calligraphic-name">
                  Nivra
                </h3>

                <div className="nivra-brand-tagline">
                  Cold Chain Intelligence
                </div>

                <p className="nivra-welcome-desc">
                  Intelligence for every cold-chain decision.
                </p>

              </div>

            </div>

            {/* =================================================
                QUICK ACTIONS
            ================================================= */}

            <div className="ai-copilot-section">

              <div className="ai-copilot-section-title">
                Quick actions
              </div>

              <div className="ai-copilot-quick-actions">

                <button
                  className="ai-copilot-chip"
                  onClick={() =>
                    handleQuickAction(
                      "What is the current temperature?"
                    )
                  }
                  type="button"
                >
                  <div className="ai-copilot-chip-icon">
                    <ThermometerIcon />
                  </div>
                  <div className="ai-copilot-chip-text">
                    <span className="ai-copilot-chip-title">Current temperature</span>
                    <span className="ai-copilot-chip-subtitle">Check the latest reading</span>
                  </div>
                </button>

                <button
                  className="ai-copilot-chip"
                  onClick={() =>
                    handleQuickAction(
                      "Are there any active alerts?"
                    )
                  }
                  type="button"
                >
                  <div className="ai-copilot-chip-icon">
                    <AlertIcon />
                  </div>
                  <div className="ai-copilot-chip-text">
                    <span className="ai-copilot-chip-title">Active alerts</span>
                    <span className="ai-copilot-chip-subtitle">View temperature alerts</span>
                  </div>
                </button>

                <button
                  className="ai-copilot-chip"
                  onClick={() =>
                    handleQuickAction(
                      "Check the status of a box"
                    )
                  }
                  type="button"
                >
                  <div className="ai-copilot-chip-icon">
                    <BoxIcon />
                  </div>
                  <div className="ai-copilot-chip-text">
                    <span className="ai-copilot-chip-title">Box status</span>
                    <span className="ai-copilot-chip-subtitle">Check monitored boxes</span>
                  </div>
                </button>

                <button
                  className="ai-copilot-chip"
                  onClick={() =>
                    handleQuickAction(
                      "Show me the maintenance information"
                    )
                  }
                  type="button"
                >
                  <div className="ai-copilot-chip-icon">
                    <MaintenanceIcon />
                  </div>
                  <div className="ai-copilot-chip-text">
                    <span className="ai-copilot-chip-title">Maintenance</span>
                    <span className="ai-copilot-chip-subtitle">Service information</span>
                  </div>
                </button>

              </div>

            </div>

            {/* =================================================
                VOICE AREA
            ================================================= */}

            <div
              className={`ai-copilot-voice-section ${listening
                ? "ai-copilot-voice-listening"
                : ""
                }`}
            >

              <div className="ai-copilot-voice-orbit">

                <span className="ai-copilot-orbit orbit-one"></span>
                <span className="ai-copilot-orbit orbit-two"></span>
                <span className="ai-copilot-orbit orbit-three"></span>

                <button
                  className={`ai-copilot-mic-button ${listening
                    ? "ai-copilot-mic-listening"
                    : ""
                    }`}
                  onClick={handleMicClick}
                  type="button"
                  aria-label={
                    listening
                      ? "Stop listening"
                      : "Start voice input"
                  }
                >

                  <span className="ai-copilot-mic-icon-wrapper">
                    <MicIcon />
                  </span>

                  {listening && (
                    <span className="ai-copilot-listening-wave">
                      <i></i>
                      <i></i>
                      <i></i>
                      <i></i>
                      <i></i>
                    </span>
                  )}

                </button>

              </div>

              <div className="ai-copilot-voice-title">
                {listening
                  ? "Listening..."
                  : "Tap to speak"}
              </div>

              <div className="ai-copilot-voice-subtitle">
                {listening
                  ? "Speak naturally"
                  : "English · हिन्दी · Hinglish"}
              </div>

            </div>

            {/* =================================================
                TRANSCRIPT
            ================================================= */}

            <div className="ai-copilot-transcript-box">

              <div className="ai-copilot-transcript-header">

                <div className="ai-copilot-transcript-label">
                  <WaveformIcon size={14} />
                  <span>Voice input</span>
                </div>

                {transcript && (
                  <button
                    className="ai-copilot-clear"
                    onClick={clearTranscript}
                    type="button"
                  >
                    Clear
                  </button>
                )}

              </div>

              <div
                className={`ai-copilot-transcript ${transcript
                  ? "ai-copilot-transcript-active"
                  : ""
                  }`}
              >

                <span className="ai-copilot-transcript-orb">
                  <NivraLogo small size={18} />
                </span>

                <span className="ai-copilot-transcript-text">
                  {transcript ||
                    "Ask Nivra anything about your cold-chain operations..."}
                </span>

              </div>

            </div>

            {/* =================================================
                SEND
            ================================================= */}

            {transcript && (
              <button
                className="ai-copilot-send-button"
                onClick={sendMessage}
                disabled={loading}
                type="button"
              >

                {loading ? (
                  <>
                    <span className="ai-copilot-spinner"></span>
                    <span>Nivra is thinking</span>
                  </>
                ) : (
                  <>
                    <span>Ask Nivra</span>
                    <SendIcon />
                  </>
                )}

              </button>
            )}

            {/* =================================================
                AI RESPONSE
            ================================================= */}

            {answer && (
              <div className="ai-copilot-answer-box">

                <div className="ai-copilot-answer-header">

                  <div className="ai-copilot-answer-orb">
                    <NivraLogo small size={24} />
                  </div>

                  <div>

                    <div className="ai-copilot-answer-title">
                      Nivra
                    </div>

                    <div className="ai-copilot-answer-subtitle">
                      Cold Chain Intelligence
                    </div>

                  </div>

                  <div className="ai-copilot-answer-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>

                </div>

                <div className="ai-copilot-answer-text">
                  {answer}
                </div>

              </div>
            )}

            {/* =================================================
                LANGUAGE
            ================================================= */}

            <div className="ai-copilot-language-section">

              <div className="ai-copilot-language-wrapper">

                <div className="ai-copilot-language-label">
                  Voice language
                </div>

                <div className="ai-copilot-language-control">

                  <GlobeIcon />

                  <select
                    id="ai-copilot-language"
                    className="ai-copilot-language-select"
                    value={language}
                    onChange={handleLanguageChange}
                  >
                    <option value="en-IN">
                      English (India)
                    </option>

                    <option value="hi-IN">
                      हिन्दी
                    </option>

                    <option value="hinglish">
                      Hinglish
                    </option>
                  </select>

                </div>

              </div>

              <div className="ai-copilot-language-info">
                {language === "hinglish"
                  ? "Hinglish uses Indian English speech recognition."
                  : `Speaking in ${language === "hi-IN"
                    ? "Hindi"
                    : "English"
                  }.`}
              </div>

            </div>

          </div>

          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="ai-copilot-footer">

            <span className="ai-copilot-footer-item">
              <WaveformIcon size={14} />
              <span>Voice-first intelligence</span>
            </span>

            <span className="ai-copilot-footer-divider"></span>

            <span className="ai-copilot-footer-item">
              <span className="ai-copilot-footer-orb">
                <NivraLogo small size={18} />
              </span>
            </span>

          </div>

        </section>
      )}
    </>
  );
}