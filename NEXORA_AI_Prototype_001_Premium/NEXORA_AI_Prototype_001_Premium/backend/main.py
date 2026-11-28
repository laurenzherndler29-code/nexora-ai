from pathlib import Path
import os
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

app = FastAPI(title="NEXORA AI", version="0.1.0")
app.mount("/assets", StaticFiles(directory=ROOT / "frontend"), name="assets")

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=12000)
    history: list[dict] = Field(default_factory=list, max_length=30)

class ChatResponse(BaseModel):
    reply: str
    mode: str

@app.get("/")
async def home():
    return FileResponse(ROOT / "frontend" / "index.html")

@app.get("/api/health")
async def health():
    return {
        "status": "online",
        "mode": "live" if os.getenv("OPENAI_API_KEY") else "demo",
        "product": "NEXORA AI"
    }

def demo_reply(message: str) -> str:
    clean = message.strip()
    lower = clean.lower()
    if any(word in lower for word in ["hallo", "hi", "hey", "servus"]):
        return "Hallo! Ich bin NEXORA. Was kann ich heute für dich erledigen?"
    if "wer bist" in lower:
        return "Ich bin NEXORA AI – dein digitaler Assistent. In diesem Prototyp kann ich chatten und Spracheingaben entgegennehmen."
    if "hilfe" in lower:
        return "Du kannst mir eine Frage stellen, eine Idee erklären lassen oder mich bitten, einen Text zu entwerfen. Die Demo-Version führt noch keine externen Aktionen aus."
    return (
        "Ich habe deine Nachricht erhalten:\n\n"
        f"„{clean}“\n\n"
        "Das ist aktuell die lokale Demo-Antwort. Verbinde im Projekt eine API über die .env-Datei, "
        "damit NEXORA echte KI-Antworten generieren kann."
    )

@app.post("/api/chat", response_model=ChatResponse)
async def chat(body: ChatRequest):
    message = body.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Die Nachricht darf nicht leer sein.")

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        return ChatResponse(reply=demo_reply(message), mode="demo")

    model = os.getenv("OPENAI_MODEL", "gpt-6.2-astra")
    # Keep a bounded, simple conversation context. Only user/assistant text is forwarded.
    input_items = []
    for item in body.history[-20:]:
        role = item.get("role")
        content = item.get("content")
        if role in ("user", "assistant") and isinstance(content, str) and content.strip():
            input_items.append({"role": role, "content": content[:12000]})
    input_items.append({"role": "user", "content": message})

    payload = {
        "model": model,
        "instructions": (
            "You are NEXORA, a helpful, clear and friendly personal AI assistant. "
            "Reply in the user's language. Be honest about limitations. "
            "Never claim to have performed actions outside this chat. "
            "Ask for confirmation before any consequential external action."
        ),
        "input": input_items
    }
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                "https://api.openai.com/v1/responses",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json=payload
            )
        if response.status_code >= 400:
            detail = response.text[:1000]
            raise HTTPException(status_code=502, detail=f"KI-Anbieter meldet einen Fehler: {detail}")
        data = response.json()
        output_text = data.get("output_text")
        if not output_text:
            chunks = []
            for item in data.get("output", []):
                for part in item.get("content", []):
                    if part.get("type") == "output_text":
                        chunks.append(part.get("text", ""))
            output_text = "\n".join(chunks).strip()
        if not output_text:
            raise HTTPException(status_code=502, detail="Die KI hat keinen lesbaren Text zurückgegeben.")
        return ChatResponse(reply=output_text, mode="live")
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Zeitüberschreitung beim KI-Anbieter.")
    except httpx.RequestError:
        raise HTTPException(status_code=502, detail="Der KI-Anbieter ist momentan nicht erreichbar.")
