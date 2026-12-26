# RSI Engenharia API

NestJS API for the RSI Engenharia website CMS, with JWT auth, MySQL, and Firebase Storage.

## Screenshot

TODO: add a screenshot or architecture image if you want one on the repo page.

## Features

- CMS data for projects, clients, feedback, and users
- JWT login for admin access
- File storage through Firebase Admin
- Prisma migrations and seed scripts
- VPS deploy scripts

## Tech Stack

- NestJS 11, TypeScript
- Prisma 6 with MySQL
- Passport JWT, bcrypt
- Firebase Admin
- PM2

## Getting Started

```bash
npm install
npm run start:dev
```

Copy `.env.example` to `.env`. The example file lists database, API key, CORS, SMTP, Firebase, JWT, and admin seed variables.

Useful scripts from `package.json`:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run seed:admin
npm run build
npm run start:prod
```

The app listens on `PORT`, default `5000` in `.env.example`.

## Project Status

This API serves `rsi-eng-site`. Production deploy notes are in the previous README history and the `scripts/` folder.
