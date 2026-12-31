# GlobalPort backend

Spring Boot 3, Java 21, Spring Security with JWT, Hibernate (JPA), PostgreSQL, Caffeine cache.

## Run

    export DB_PASSWORD='choose-one'
    export JWT_SECRET="$(openssl rand -base64 48)"
    export ADMIN_EMAIL='you@example.com'
    export ADMIN_PASSWORD='at-least-12-characters'
    export PAYMENTS_TEST_MODE=true        # local testing only
    docker compose up -d
    mvn spring-boot:run

Design: see [DESIGN.md](DESIGN.md).

## Demo data
To create the six sample HR accounts and 400 jobs on your own computer:

    export SEED_DEMO=true
    export SEED_DEMO_PASSWORD='choose-one'

All six accounts use that password. On a public demo, use test details only: anyone with the password can see applicants to these companies.

## Connect the website
    cd ../globalport-app
    VITE_API_URL=http://localhost:8080 npm run dev

## AI assistant (Gemini)

1. Create a free API key in Google AI Studio (https://aistudio.google.com).
2. Keep it on a server only. Never put it in React code, a `VITE_` variable or Git.

| Where you run it | How to set the key |
|---|---|
| Vercel (frontend) | Set the project Root Directory to `globalport-app`, add the environment variable `GEMINI_API_KEY`, redeploy |
| `npm run dev` | Put `GEMINI_API_KEY=...` in `globalport-app/.env.local` (ignored by Git) |
| Spring backend | `export GEMINI_API_KEY=...` |

The default model is `gemini-helium`; change it with `GEMINI_MODEL`.
GitHub Pages cannot run server code, so the assistant does not answer there unless `VITE_API_URL` points to the backend.

Free tier: it has rate limits, and Google may use what you send to improve its products.
The Vercel chat function needs no sign-in, so anyone who finds it can use up your quota.
The admin "AI opinion" sends ID documents to Google, so it is off unless `AI_REVIEW_ENABLED=true`.

## Before going live
- Email verification (needs a mail service) and password reset.
- A real payment gateway such as Razorpay, with server-side signature checks. Keep `PAYMENTS_TEST_MODE=false`.
- HTTPS, database migrations (Flyway), file virus scanning, and a privacy policy for ID documents.
- If you run more than one server, move the cache and login limiter to Redis.
