# DocuChat

DocuChat is a local PDF chat app with a FastAPI backend, ChromaDB document storage, Ollama embeddings/chat, and a Next.js frontend.

## Screenshots

### Home

![DocuChat home screen](./frontend/public/screenshots/homescreen.png)

### PDF Chat With Citations

![PDF preview with chat answer and citations](./frontend/public/screenshots/pdf-chat-answer.png)

### Settings

![Settings menu with model and response controls](./frontend/public/screenshots/settings.png)

### Delete Confirmation

![Delete document confirmation dialog](./frontend/public/screenshots/delete-confirmation.png)

## Features

- Upload one or more PDFs into a saved document session.
- Chat with local Ollama models using retrieved PDF context.
- Stream answers token by token.
- Cite source pages and show retrieved source snippets.
- Click citations to jump the preview to the cited page.
- Save previous documents and chat history locally.
- Rename and delete saved documents with confirmation.
- Switch model, response style, source count, strict citation mode, and dark mode from Settings.
- Regenerate the latest answer.
- Use a mobile Preview/Chat tab layout.

## Local Setup

### 1. Start Ollama

Install Ollama, then pull the models:

```powershell
ollama pull llama3
ollama pull nomic-embed-text
```

If Ollama is not already running:

```powershell
ollama serve
```

### 2. Start The Backend

```powershell
cd C:\Users\terry\OneDrive\Documents\DocuChat\docuchat\backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Backend health check:

```powershell
curl.exe http://localhost:8000/
```

### 3. Start The Frontend

```powershell
cd C:\Users\terry\OneDrive\Documents\DocuChat\docuchat\frontend
npm run dev
```

Open:

```text
http://localhost:3000
```

## Environment

Backend `.env`:

```text
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_CHAT_MODEL=llama3
OLLAMA_EMBED_MODEL=nomic-embed-text
```

Frontend `.env.local`:

```text
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Useful API Checks

Upload a PDF:

```powershell
curl.exe -X POST http://localhost:8000/upload -F "files=@C:\Users\terry\Downloads\resume.pdf"
```

List saved documents:

```powershell
curl.exe http://localhost:8000/documents
```

List installed chat models:

```powershell
curl.exe http://localhost:8000/models
```

## Deployment Notes

This portfolio version is intentionally local-only. It uses Ollama on your PC so the app can run privately without API costs.

Local-only demo choice:

- Run Ollama locally.
- Run the FastAPI backend locally.
- Run the Next.js frontend locally.
- Demo at `http://localhost:3000`.

Hosted deployment would require one of these changes:

- Switch the backend back to a hosted model API.
- Or run a secure, reachable Ollama server.
- Or deploy on hardware that can run the selected local models.

## Project Docs

- [Testing checklist](./TESTING.md)
- [Final demo flow](./DEMO_FLOW.md)

## Known Limitations

- The PDF preview still uses the browser's built-in PDF renderer. Citation clicks jump to the page and show the source snippet above the preview, but exact text highlighting inside the PDF would require adding a full PDF.js text-layer viewer.
- Ollama speed depends on the local machine and selected model.
- Local saved documents live in backend runtime folders and are intentionally ignored by Git.
