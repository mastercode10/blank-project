# Fintech Platform Monorepo

This repository contains the backend API and frontend applications for a multi-currency fintech platform inspired by AirTM and Bybit, with a focus on African markets (Nigeria, Kenya, South Africa, Ghana) and both fiat and crypto support.

## Structure

- `apps/api` – Backend API (NestJS, TypeScript)
- `apps/web` – Web frontend (Next.js, React) — _to be added_
- `apps/mobile` – Mobile app (React Native, Expo) — _to be added_

## Getting Started (Backend API)

1. Install dependencies:

```bash
cd apps/api
npm install
```

2. Run the development server:

```bash
npm run start:dev
```

3. The API will be available at:

- Base URL: `http://localhost:3001/api`
- Health check: `http://localhost:3001/api/health`

## Next Steps

- Implement authentication and user management.
- Add wallet and ledger modules to support multi-currency balances.
- Add P2P marketplace and gift card exchange features.