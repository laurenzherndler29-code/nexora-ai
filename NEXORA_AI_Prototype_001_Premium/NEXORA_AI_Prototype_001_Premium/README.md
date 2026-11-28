# NEXORA AI — Prototype 001 Premium Edition

A starter project for a black-and-violet premium AI assistant that runs in a browser and inside a Windows desktop shell.

## Requirements
- Windows 10/11
- Python 3.11+
- Node.js 20+ (only needed for the Electron desktop shell)
- Optional: an OpenAI API key for live AI responses

## 1. Start the web app
1. Extract the ZIP.
2. Double-click `start-web.bat`.
3. Open http://127.0.0.1:8000

The app works in demo mode without an API key. Demo mode is not a real AI model.

## 2. Enable live AI responses
1. Copy `.env.example` to `.env` in the project root.
2. Add your API key and choose a model available to your API account.
3. Restart `start-web.bat`.

Example:
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-6.2-astra

Keep `.env` private. Never put API keys in frontend JavaScript or publish them to GitHub.
API usage may cost money.

The backend uses the OpenAI Responses API. See:
https://platform.openai.com/docs/api-reference/responses

## 3. Run the Windows desktop shell
First start the web app with `start-web.bat`.
Then open a second terminal in the `desktop` folder and run:

    npm install
    npm start

The desktop shell loads the local web app at http://127.0.0.1:8000.

## Voice support
Voice input uses the browser's Web Speech API and depends on browser/OS support and microphone permission. In Electron, microphone access may depend on the installed Electron/Chromium version. Text chat remains available if speech recognition is unsupported.

## Current prototype limitations
- No user accounts, cloud sync, calendar integration, email sending, or computer control yet.
- Chat history is stored in this browser's local storage only.
- Do not use this prototype for sensitive information.
- The demo mode returns simple local sample responses.
- Before public launch, add authentication, rate limiting, robust logging, privacy controls, security review, tests, and proper deployment.

## Project structure
- `backend/main.py` — FastAPI API and AI provider integration
- `frontend/` — responsive web interface
- `desktop/` — Electron desktop wrapper
- `start-web.bat` — Windows launcher
