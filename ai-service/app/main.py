import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .chatbot import validate_model_text
from .model_loader import MODEL_ID, qwen_model
from .schemas import ChatRequest, GenerateRequest, GenerateResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    qwen_model.load()
    yield
    qwen_model.model = None
    qwen_model.tokenizer = None


app = FastAPI(title="VELORA Qwen3 Local AI Service", lifespan=lifespan)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("AI_SERVICE_CORS_ORIGINS", "http://127.0.0.1:3000").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/health")
def health():
    return {
        "status": "ok" if qwen_model.model is not None else "loading",
        "model": MODEL_ID,
        "device": "cpu",
    }


@app.post("/generate", response_model=GenerateResponse)
def generate(request: GenerateRequest):
    try:
        messages = [message.model_dump() for message in request.messages]
        text, elapsed = qwen_model.generate(messages, request.max_new_tokens)
        return GenerateResponse(
            text=validate_model_text(text),
            model=MODEL_ID,
            elapsed_seconds=round(elapsed, 3),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Model generation failed") from exc


@app.post("/chat", response_model=GenerateResponse)
def chat(request: ChatRequest):
    messages = [message.model_dump() for message in request.history]
    messages.append({"role": "user", "content": request.message})
    try:
        text, elapsed = qwen_model.generate(messages)
        return GenerateResponse(
            text=validate_model_text(text),
            model=MODEL_ID,
            elapsed_seconds=round(elapsed, 3),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Model generation failed") from exc
