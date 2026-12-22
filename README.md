# SNN Digital

Premium Next.js storefront and admin for **SNN DIGITAL**.

## Stack

- Next.js App Router + TypeScript + Tailwind CSS
- Dynamic store API
- File store locally, PostgreSQL on DigitalOcean when `DATABASE_URL` is set

## Run

```bash
cd website
npm install
copy .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Admin: [http://localhost:3000/admin](http://localhost:3000/admin)

Default local login, until env is set:

- Email: `admin@snndigital.local`
- Password: `ChangeMe-SNN-Admin`

## DigitalOcean

Set the values from `.env.example` in App Platform environment variables.
Attach Managed PostgreSQL and paste `DATABASE_URL`.
Razorpay keys stay in env; Admin only chooses the gateway.
