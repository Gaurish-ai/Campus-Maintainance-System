# API reference (prototype)

Next.js route handlers live in `web-app/src/app/api/`. The following contracts describe the available source, not a separately executed API conformance test. Use the local base URL `http://localhost:3000` or the deployed application. The shared application state is stored in Neon Postgres when the database environment variables are configured.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/chat` | Reports Gemini configuration status |
| POST | `/api/chat` | Conversational response |
| POST | `/api/classify` | Structured extraction and completeness |
| GET | `/api/state` | Reads the shared complaint and incident state |
| PUT | `/api/state` | Saves the shared complaint and incident state |

## POST /api/classify

Send JSON `{"message":"Water is leaking from a tap in Hostel B room 214"}`. The handler returns `success`, `title`, `category`, `location`, `room`, `is_complete`, `missing_info`, `clarification_question` and model/source metadata where applicable. Missing fields can be null. Empty messages return HTTP 400; unexpected processing failures return HTTP 500. When Gemini cannot provide usable output, keyword and regular-expression rules are used.

## GET /api/chat

Returns `online`, `provider`, `model`, `configured` and `message`. Configuration status does not establish live provider availability.

## POST /api/chat

Send JSON `{"message":"Hello"}`. Optional fields include `history` (user/assistant entries with `role` and `content`), `systemPrompt` and `triageContext`. The handler limits history to the latest six entries. Responses contain `success`, `reply`, `model`, and `source` (`gemini-live`, `gemini-fallback` or `gemini-not-configured`); fallback may include `setupRequired` and `geminiError`. Empty messages return HTTP 400; unexpected failures return HTTP 500.

## Shared state API

`GET /api/state` initializes and returns the benchmark state on first use, then returns the shared Postgres record. `PUT /api/state` accepts the complete operational state, including `complaints` and `incidents`, and persists it in Neon Postgres. The frontend saves changes through this route and retains browser localStorage only as an offline fallback.

API credentials are server-side (`GEMINI_API_KEY`, optional `GEMINI_MODEL`, and the Neon database URL). The current prototype has no user authentication, so all visitors share one operational state; do not use it for real emergencies or sensitive reports.
