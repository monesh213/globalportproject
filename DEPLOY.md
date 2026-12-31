# Put GlobalPort online

One Render service runs the Spring Boot API and serves the React website. The database is PostgreSQL on Neon.

## 1. Database
Create a free project at https://neon.tech and note the host, database, user and password.

## 2. App
At https://render.com choose New > Blueprint, pick this repository and fill in:

| Name | Value |
|---|---|
| DB_URL | `jdbc:postgresql://HOST/DATABASE?sslmode=require` |
| DB_USER, DB_PASSWORD | from Neon |
| ADMIN_EMAIL | your email |
| ADMIN_PASSWORD | 12 characters or more, not used anywhere else |
| SEED_DEMO_PASSWORD | 8 characters or more, different from the admin password |
| GEMINI_API_KEY | from Google AI Studio |

When the deploy finishes, open the address Render shows.

## Demo logins for reviewers
`hr@kaveritech.example`, `hr@nilgiricloud.example`, `hr@indusdata.example`, `hr@rhinedigital.example`,
`hr@maplestack.example`, `hr@harbourbyte.example`, all with your SEED_DEMO_PASSWORD.

Anyone who has that password can see the people who applied to those companies,
so use test details only.

## Good to know
- Payments are in test mode: no money moves. Do not enter real card details.
- The free service sleeps when idle. Open the site a few minutes before showing it.
- There is no email verification or password reset yet.
