# KORA Foods

A restaurant ordering, catering, and kitchen operations platform. The full-stack
application lives in [`korafoods/`](./korafoods/); see its
[`README.md`](./korafoods/README.md) for features, setup, and environment
variables.

The app contains a React/Vite frontend and an Express API. For a Vercel project,
set the project Root Directory to `korafoods`. Configure the server runtime and
Supabase environment variables before using it in production; the local JSON
store is not persistent on serverless deployments.