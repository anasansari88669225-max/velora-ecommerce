# VELORA Qwen3-1.7B local AI service

This service loads the official Hugging Face `Qwen/Qwen3-1.7B` model once and exposes a local CPU-only HTTP API.
The VELORA Next.js backend remains responsible for Prisma database access and allowlisted product tools.

## Resource warning

The system check found 288.7 GB free disk but only about 0.47 GB currently free RAM. The FP16
model alone may require roughly 3–4 GB RAM, with additional overhead for loading and generation.
Windows 8 GB RAM systems are expected to be borderline. Do not replace the model with a smaller
or quantized repository silently; keep `Qwen/Qwen3-1.7B` as the configured model.

## Windows PowerShell setup

```powershell
cd "C:\Users\Anus Ansari\Downloads\web"
python -m venv ai-service\.venv
ai-service\.venv\Scripts\python.exe -m pip install --upgrade pip
ai-service\.venv\Scripts\python.exe -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
ai-service\.venv\Scripts\python.exe -m pip install -r ai-service\requirements.txt
```

## Start

```powershell
cd "C:\Users\Anus Ansari\Downloads\web"
$env:QWEN_MODEL_ID="Qwen/Qwen3-1.7B"
ai-service\.venv\Scripts\python.exe -m uvicorn ai_service.app.main:app --app-dir ai-service --host 127.0.0.1 --port 8000
```

The module path is `app.main` if the working directory is `ai-service`:

```powershell
cd "C:\Users\Anus Ansari\Downloads\web\ai-service"
$env:QWEN_MODEL_ID="Qwen/Qwen3-1.7B"
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

## Endpoints

- `GET /health`
- `POST /generate`
- `POST /chat`
