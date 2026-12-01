# Finance Quest

Free, browser-based Class 12 commerce finance quiz covering **Accountancy**, **Money & Banking**, **Government Budget & Open Economy**, **Financial Management**, and **Financial Markets**. Questions are served from Cloudflare D1 with open source attribution and licence metadata, and correct answers leave your personal rotation until the full bank is covered.

- **Live App**: https://finance-quest.pages.dev
- **Author & Portfolio**: [Bhavik Sakarkar](https://bhavik-sakarkar-portfolio.pages.dev)

## Secrets & Environment
Runtime secrets (`TURNSTILE_SECRET_KEY`, `CERT_BYPASS_SECRET`) are stored strictly in Cloudflare Pages secrets (`wrangler pages secret put`) or local gitignored `.dev.vars` — never committed to Git.

```bash
bun install
bun run build
bunx wrangler pages deploy dist --project-name finance-quest --branch main
```
