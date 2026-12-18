# CHSS Portal

## Run locally

Install the frontend and API dependencies once:

```bash
npm install
npm install --prefix server
```

The MongoDB connection is kept in `server/.env`, which is ignored by Git. Copy
`server/.env.example` if setting up another environment and provide the MongoDB
URI plus the database name in `MONGODB_DB_NAME`.

Start both the API and frontend together:

```bash
npm install
npm run dev:all
```

Alternatively, run `npm run dev` and `npm run dev:server` in separate terminals.

The API reads the `CHS` database by default and exposes dashboard data at
`/api/dashboard`. Vite proxies `/api` requests to `http://localhost:4000`.

MongoDB is disabled in the frontend by default. To enable database authentication and
live dashboard data, create a root `.env` file with:

```env
VITE_ENABLE_MONGODB=true
```

## Paid receipts on WhatsApp

The portal can send a PDF copy of a paid maintenance receipt using Meta's
WhatsApp Business Cloud API. Before enabling it:

1. Set up a WhatsApp Business account, a Cloud API phone number and a token
   with permission to send messages and upload media.
2. Obtain approval for a utility message template with a **document header**
   and a fixed body without variables, for example: "Your paid maintenance
   receipt is attached." Use the approved template name and language below.
3. Configure these values in `server/.env` and restart the API:

   ```env
   WHATSAPP_ACCESS_TOKEN=your_server_side_token
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
   WHATSAPP_GRAPH_API_VERSION=v24.0
   WHATSAPP_TEMPLATE_NAME=paid_maintenance_receipt
   WHATSAPP_TEMPLATE_LANGUAGE=en
   WHATSAPP_DEFAULT_COUNTRY=PK
   ```

   Set the API version to one supported by your Meta account. The optional
   country is an ISO 3166-1 alpha-2 code used for local-format numbers;
   otherwise numbers must include their international country code.
4. Record each owner's explicit WhatsApp consent in their owner record and
   make sure their contact number is a valid WhatsApp number.

Only receipts issued with status **Paid** are sent, including paid receipts
generated in bulk. The selected owner and house must match the saved owner
record. Unpaid and partially paid receipts are never sent. The receipt is saved
even if WhatsApp is unavailable, the owner has not opted in, or the number is
invalid; review the reported WhatsApp status instead of issuing it again.
`sent` means the API accepted the message, not that it was delivered or read.
An `unknown` or `pending` result needs checking in the WhatsApp Business
account before attempting another send: resending may produce duplicates.
This integration does not automatically retry or track delivery webhooks.

## Security

Never commit `server/.env` or expose the MongoDB URI in frontend code. Rotate a
database password if it has been shared publicly.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
