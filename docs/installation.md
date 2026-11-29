# Installation and local execution

The prototype was built successfully on macOS (Apple Silicon), Node.js v22.23.5, npm 10.9.9, Next.js 14.2.35. Other environments have not been verified here.

```bash
git clone https://github.com/Gaurish-ai/Campus-Maintainance-System.git
cd Campus-Maintainance-System/web-app
npm ci
npm run build
npm run start
```

Open http://localhost:3000. For development use `npm run dev` instead of the production server. Stop an active server with Ctrl+C before starting another on the same port.

For live Gemini and local Postgres persistence, create `web-app/.env.local` (never commit or share credentials):

```dotenv
GEMINI_API_KEY=YOUR_PRIVATE_KEY
GEMINI_MODEL=gemini-flash-lite-latest
DATABASE_URL=YOUR_NEON_POSTGRES_CONNECTION_STRING
```

Confirm the file is ignored (`git check-ignore .env.local`), then rebuild/restart. The moving model alias is optional. Get your own key from [Google AI Studio](https://aistudio.google.com/apikey). Never expose the key in a screenshot or client-side variable. The hosted chatbot was verified separately; the fresh-clone local environment did not have a key.

The build passed compilation, lint and types, and generated 15/15 static pages. In Vercel, the Neon integration injects the protected database variables for Production and Preview automatically. Browser localStorage is retained only as an offline fallback, and role selection is not authentication.

If the test kit has been copied into `web-app/tests/`, run `node tests/check.cjs` after installation. The isolated harness is not a complete browser integration suite.
