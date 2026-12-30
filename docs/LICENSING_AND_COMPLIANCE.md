# India Esports Licensing, Legal & Compliance Checklist

> **Disclaimer:** This guide summarizes operational checkpoints and is **not legal or tax advice**. Consult a practicing Indian advocate and Chartered Accountant (CA) before running commercial events.

## 1. Business Entity Registration
- Consider registering a **Private Limited Company** or **LLP** (via MCA) if running sponsored or commercial tournaments.
- Consider trademark filing (Class 41 — Esports & Event Hosting; Class 9/42 if shipping an app) for your brand name and logo.

## 2. Online Gaming & Esports Regulatory Compliance (PROG Act 2025 / Rules 2026)
- **Esports vs. Real-Money Wagering:** Legitimate **esports** are distinct from wagering games. This platform does **not** include online payment gateways, wallets, betting pools, or wagering mechanics.
- **OGAI Registration:** Check whether your organization/esports events need registration with the **Online Gaming Authority of India (OGAI)**.
- Publish age guidelines (parental consent for minors under 18 per DPDP Act).

## 3. Off-Platform Prizes & Taxes
- If you distribute cash prizes directly outside the website, confirm applicable **TDS** (Section 194BA / 115BBJ) and **GST** requirements with a CA before paying out.

## 4. Garena Free Fire IP & Community Tournament Guidelines
- Free Fire logos, characters, artwork, and trademarks belong exclusively to **Garena**.
- Do **not** imply official Garena sponsorship, and do **not** use protected circuit names (e.g., "FFIC" / "FFWS").
- Display the unofficial community disclaimer in your footer (wired via `SITE_CONFIG.gameDisclaimer`).
- For **large commercial/sponsored tournaments**, contact Garena's regional India esports team to request written authorization.

## 5. Data Protection (India DPDP Act)
- Mask PII publicly (emails and phone numbers — enforced in `src/lib/security.ts`).
- Designate a **Grievance Officer** email inside `/legal/privacy`.
- Honor account deletion requests where legally applicable.
