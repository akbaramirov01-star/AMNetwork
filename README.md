# AM Network

**AM Network is a free platform that connects people in need with givers — charities and donors in any country — with
the help of AI. Money never passes through AM Network, and nothing is taken from Zakat.**

Website: [amnetwork.io](https://amnetwork.io) · contact@amnetwork.io

## How it works

1. A person in any country sends a request at `/apply/`, in their own language.
2. An AI review suggests which of the 8 Zakat categories (Quran 9:60) the request *may* fit, what to check and any red flags.
   It is a hint, not a fatwa. The AI never sees the name, phone, e-mail or address.
3. Givers approved by the admin see anonymised requests, each labelled "Not verified by AM Network".
4. The giver checks the request themselves and helps the person directly. Contact details are shared only with the
   applicant's consent; a secure chat is available.
5. If the giver wishes, the help is recorded in the open report (`/transparency/`) — no names, phones or addresses. Each entry
   carries a SHA-256 fingerprint linked to the previous one, so any quiet change breaks the chain. It proves the records were
   not changed afterwards, not that a request was genuine or that help arrived.

Money never passes through AM Network. No fees are taken from Zakat, and there is no token.

## Status (November 2026)

- **Ready:** free Islamic tools (Quran, hadith, dua, prayer times, Qibla, calendar, 99 Names, tasbeeh, Zakat calculator),
  AM Academy, the request form (`/apply/`) with AI review, and accounts for applicants, givers and the admin (`/cabinet/`).
- **Next (December 2026):** apps for the App Store and Google Play; bringing in charities and donors from different countries.
- **Later, once there is income:** our own trained verifiers (always shown with who checked, when and how), review of the
  model by qualified Islamic scholars, registering the organisation.

No partners are confirmed. AM Network is not Sharia-certified; we are seeking review by qualified Islamic scholars.

## Repository

- Static multi-page site (vanilla JS + CSS), hosted on GitHub Pages; works offline as a PWA, 10 languages.
- `cabinet/`, `transparency/`, `supabase/schema.sql` — the matching platform on Supabase (row-level security, EU region).
- `ai_scoring/` — Flask backend on Render (assistant, Academy, push reminders) and its tests.
- `docs/whitepaper/` — whitepaper source; `AM_Network_Whitepaper_EN.pdf` is built from it.
- `contracts/` — archived prototype from an earlier model; not used, not deployed.

Wording for any public text: `docs/messaging-2026-11.md`. Decision record: `docs/strategy-2026-11.md`.
