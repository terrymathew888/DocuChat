# DocuChat Testing Checklist

Use this checklist before recording a demo or sharing the project.

## Startup

- Ollama is running.
- `llama3` is installed.
- `nomic-embed-text` is installed.
- Backend starts at `http://localhost:8000`.
- Frontend starts at `http://localhost:3000`.
- Settings opens without warnings when Ollama is available.

## Upload

- Upload one text-based PDF.
- Upload multiple PDFs in one session.
- Upload rejects non-PDF files.
- Upload gives a clear message for scanned/no-text PDFs.
- Saved document appears without refreshing.

## Documents

- Select an older saved document.
- Rename a document.
- Delete a document and confirm the warning dialog names the document.
- Deleted documents disappear from the rail.
- Recently opened documents sort upward after refresh.

## Preview

- Preview loads saved PDFs.
- Zoom in/out keeps the PDF centered.
- Multi-document sessions can switch documents.
- Clicking a citation jumps to the cited page.
- Clicking a citation shows the source snippet above the preview.

## Chat

- Ask a document-specific question.
- Response streams token by token.
- Response time appears under the answer.
- Source chips appear under the answer.
- Regenerate re-runs the latest question.
- Clear chat removes saved history.
- Concise, Balanced, and Detailed styles change answer length.
- Strict citation mode makes answers more conservative.
- Source count changes how many citations are used.

## Failure States

- Stop Ollama and confirm Settings explains the issue.
- Choose a missing model and confirm chat explains the issue.
- Stop the backend and confirm upload/chat explain the issue.

## Mobile

- Sidebar/upload section is usable.
- Preview and Chat tabs switch correctly.
- Chat input remains reachable.
- Document preview does not overlap the chat panel.
