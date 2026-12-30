# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.2.x` (Web & Desktop) | Yes |
| `3.9.x` (Companion Extension) | Yes |
| Older versions | Please upgrade to the latest release |

## Privacy & Threat Model

MarkItDown Studio is designed to be **local-first**:

- Web conversions execute strictly inside the user's browser sandbox using local Web APIs / WASM.
- Desktop conversions execute locally via the bundled Python worker (`python/markitdown_worker.py`).
- Browser Companion Extension scripts operate only on explicitly declared AI chat domains and local storage, with zero private signing keys in the repository.
- Optional cloud account sync requires explicit self-hosted configuration (`VITE_CLERK_PUBLISHABLE_KEY`, `VITE_API_BASE_URL`).

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately via:

1. **GitHub Security Advisories** (preferred): Open a private advisory in this repository's **Security** tab.
2. **Email**: Send details to `captainbangladesh109@gmail.com` with subject line `[SECURITY] MarkItDown Studio: <short summary>`.

Include:
- Affected component (Web UI, Electron Desktop, Python worker, or Browser Extension)
- Steps to reproduce or proof-of-concept
- Potential impact and suggested remediation (if any)

## Response Timeline

- **Acknowledgement**: within 48 hours
- **Triage & severity assessment**: within 5 business days
- **Fix / coordinated disclosure**: target within 30 days depending on severity

We appreciate responsible disclosure and will credit reporters in release notes unless anonymity is requested.
