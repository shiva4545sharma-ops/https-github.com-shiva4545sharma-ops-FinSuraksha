# FinSuraksha

**Learn Money. Stay Safe. Build a Better Future.**

FinSuraksha is an educational financial-literacy and digital-safety platform designed to make everyday money skills, banking basics, digital payments and cyber-safety guidance easier to understand. The project focuses on accessible learning for people across India, including regional-language and voice-assisted experiences.

## Project links

- **Live website:** https://fin-suraksha.vercel.app/
- **Google AI Studio project:** https://ai.studio/apps/730e35b1-dfc3-49ca-9258-d070f0a7bb4d
- **Latest GitHub repository:** https://github.com/shiva4545sharma-ops/https-github.com-shiva4545sharma-ops-FinSuraksha
- **Original GitHub repository:** https://github.com/shiva4545sharma-ops/FinSuraksha

## Main features

- Financial learning modules for banking, savings, budgeting, loans and digital payments.
- Interactive UPI and financial-literacy learning experiences.
- Cyber-safety guidance, scam-awareness content and educational alerts.
- Regional-language interface with language resources.
- FinSuraksha Saathi AI learning assistant powered by Google Gemini.
- Voice-oriented learning and text-to-speech capabilities.
- Video Learning Centre with published learning content and an admin content workflow.
- Responsive interface for mobile, tablet and desktop screens.

## Technology stack

- React 19 and TypeScript
- Vite
- Tailwind CSS
- Express
- Google GenAI SDK
- i18next and react-i18next
- Lucide React
- Motion

## Run locally

Requirements: Node.js 22 or later and npm (or Bun, if you prefer the included Bun lockfile).

```bash
npm install
npm run dev
```

The development server is started through `tsx server.ts`.

Create a production frontend build:

```bash
npm run build
```

Run the TypeScript check:

```bash
npm run lint
```

## Environment variables

Copy `.env.example` to `.env` and configure values locally:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Enables Google Gemini-backed assistant and AI features. |
| `APP_URL` | Optional public application URL used by the server for app links and callbacks. |
| `ADMIN_PASSCODE` | Required production admin passcode for the video-learning CMS. |
| `ADMIN_SESSION_SECRET` | Required production HMAC signing secret (at least 32 characters) for stateless admin sessions. |
| `USER_SESSION_SECRET` | Required production HMAC signing secret (at least 32 characters) for Phase 6 user accounts & progress sync. |

Never commit real API keys, passcodes or other secrets. Configure production secrets in your hosting provider's environment-variable settings.

## Deployment notes

This repository currently runs an Express server alongside the Vite frontend. The server starts with `app.listen()` locally and exports API routes for Vercel. Admin sessions use signed, expiring tokens so they work across serverless invocations. Rate-limit counters and content storage still require a persistent shared backend for reliable multi-instance production use. A Vite static build alone does not deploy those Express API routes.

Before using this repository as a complete production deployment on Vercel, the Express server needs a Vercel-compatible function entry point and the CMS/content storage needs a persistent backend suitable for serverless execution. Configure `GEMINI_API_KEY`, `ADMIN_PASSCODE`, and a random `ADMIN_SESSION_SECRET` (at least 32 characters) as Vercel environment variables before using AI and admin features. Public first-run admin setup is disabled in production; do not expose an admin setup page. Do not place secrets in source code or README files.

## Important scope and safety notes

FinSuraksha is an educational project. It is not a bank, lender, regulator, government portal or emergency reporting service. Educational scam examples must not be presented as verified live incidents. Verify financial and cyber-safety guidance through official sources.

If money has been lost to cyber financial fraud in India, contact the bank immediately and report through **1930** or https://cybercrime.gov.in/.

## Official learning and reporting resources

- RBI: https://www.rbi.org.in/
- SEBI Investor Education: https://investor.sebi.gov.in/
- NPCI: https://www.npci.org.in/
- National Cyber Crime Reporting Portal: https://cybercrime.gov.in/
- Sanchar Saathi: https://sancharsaathi.gov.in/
- CERT-In: https://www.cert-in.org.in/

Always confirm current guidance on the original official website.
