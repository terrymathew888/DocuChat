# Final Demo Flow

This is the recommended local-only portfolio demo.

## 1. Start The App

Open three PowerShell windows.

Ollama:

```powershell
ollama serve
```

Backend:

```powershell
cd C:\Users\terry\OneDrive\Documents\DocuChat\docuchat\backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Frontend:

```powershell
cd C:\Users\terry\OneDrive\Documents\DocuChat\docuchat\frontend
npm run dev
```

Open `http://localhost:3000`.

## 2. Upload A PDF

- Drag a resume, manual, report, or class document into the left rail.
- Click Upload selected.
- Wait for the document to appear in the saved document list.

## 3. Ask Strong Demo Questions

Use questions that force the app to cite the document:

- What is this document mainly about?
- What experience does this person have?
- What are the most important details on page 1?
- Summarize the document in five bullet points.
- What evidence supports that answer?

## 4. Show Source Grounding

- Click a source chip under the answer.
- Point out that the preview jumps to the source page.
- Point out the source snippet above the preview.

## 5. Show Controls

- Open Settings.
- Switch between Concise, Balanced, and Detailed.
- Change Source count.
- Turn on Strict citation mode.
- Regenerate the last answer.

## 6. Show Document Management

- Rename the document.
- Select an older saved document.
- Clear chat.
- Delete a document and show the confirmation dialog.

## 7. Explain Deployment Choice

This version is a local-only portfolio app because it uses Ollama on the developer machine. That keeps model usage free and private. A hosted deployment would require either switching back to a hosted API provider or running a reachable Ollama server.
