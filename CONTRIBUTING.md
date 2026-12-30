# Contributing to MarkItDown Studio

Thank you for your interest in contributing to **MarkItDown Studio**! Contributions across the web converter, Electron desktop app, Python worker, browser extension, documentation, and translations are welcome.

## Development Setup

No `.env` files, API keys, or cloud accounts are required for local development.

```bash
git clone https://github.com/CaptAbrar/markitdown-studio.git
cd markitdown-studio
npm install
npm test
npm run verify:extension
npm run build
```

For interactive development:

```bash
npm run dev
```

## Making Changes

1. Fork the repository and create a feature branch from `main` (e.g., `feat/pdf-table-fix` or `fix/extension-gemini-export`).
2. Keep pull requests focused and minimal.
3. Add or update unit tests in `src/lib/*.test.js` when modifying conversion logic, extraction summaries, SEO helpers, or i18n translations.
4. When modifying anything inside `MarkItDown Companion Extension/`, always run `npm run verify:extension` to confirm strict UTF-8 without BOM and Chromium non-character compliance.
5. Never commit `.env*`, `.dev.vars`, `*.pem`, `*.crx`, build outputs (`dist/`, `release/`), or private credentials.

## Verification Checklist

Before opening a pull request, ensure all of the following pass locally:

```bash
npm test
npm run verify:extension
npm run lint
npm run build
```

## Commit Conventions

We follow Conventional Commits:
- `feat:` — new user-facing capability
- `fix:` — bug fix
- `docs:` — documentation updates
- `chore:` — maintenance, dependencies, CI
- `test:` — tests only

## License

By submitting a pull request, you agree that your contribution will be licensed under the [MIT License](LICENSE).
