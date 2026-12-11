# SparkX '26 — Submission 2: CeylonBridge.lk (UI & UX Prototype)

**Team:** NovaX  
**Product:** CeylonBridge.lk — *Connecting Sri Lankan artisans and small producers to international marketplaces*

---

## Quick Links

| Resource | Link / File |
| :--- | :--- |
| **Live Interactive Prototype** | [ceylonbridge-export-ejh8.bolt.host](https://ceylonbridge-export-ejh8.bolt.host/) |
| **Walkthrough Video Recording** | [Google Drive Folder](https://drive.google.com/drive/folders/1XJ_ufnUcLrelj1anIxBpFQKeQFm3_qLW?usp=sharing) *(see [`walkthrough/Recording`](./walkthrough/Recording))* |
| **Submission 2 Report (PDF)** | [`SparkX26_S2_NovaX.pdf`](./SparkX26_S2_NovaX.pdf) |
| **Submission 1 Context (PDF)** | [`../submission_1/SparkX26submission_1_NovaX.pdf`](../submission_1/SparkX26submission_1_NovaX.pdf) |

---

## Overview

**CeylonBridge.lk** is a mobile-first, trilingual (**Sinhala, Tamil, and English**) platform that helps small-scale Sri Lankan craft producers price their products for international buyers, improve and publish listings to global marketplaces (such as Etsy and eBay) through an international seller-of-record model, and track orders from local parcel handover to Sri Lankan Rupee (`Rs`) bank payouts.

**Submission 2** delivers our interactive UI/UX prototype and accompanying 5-page design report, grounded in Round 1 field surveys across 12 Sri Lankan districts and validated through unassisted usability testing with artisans at Ape Gama, Battaramulla.

> [!TIP]
> Open the [Live Prototype](https://ceylonbridge-export-ejh8.bolt.host/) and tap the **Demo states** control to jump straight into 13 pre-configured user states, edge cases, and order-to-payout simulations without completing manual registration.

---

## Folder Structure

```text
docs/submission_2/
├── README.md                 # Submission 2 overview and evaluator guide
├── SparkX26_S2_NovaX.pdf     # 5-page UI/UX prototype report, user flows & testing summary
├── prototype_export/         # Reserved directory for exported prototype source/assets
│   └── .gitkeep
└── walkthrough/
    ├── link                  # Direct URL to the hosted interactive prototype
    └── Recording             # Google Drive link to the recorded prototype walkthrough
```

---

## Core User Journey

The prototype guides first-time exporters from onboarding to receiving export payouts in clear, resumable steps:

```mermaid
flowchart LR
    A["1. Language Selection (සිංහල / தமிழ் / English)"] --> B["2. +94 Verification & 5-Step Maker Profile"]
    B --> C["3. Add Product (Photo Guidance + Voice Input)"]
    C --> D["4. International Price Check & Demand"]
    D --> E["5. Improvement Tips (Ways to Earn More)"]
    E --> F["6. Review & Publish Listing"]
    F --> G["7. 6-Step Order Tracking & LKR Payout"]
```

### Key Prototype Capabilities

1. **Full-Script Trilingual Onboarding**
   - Live language switching between **සිංහල**, **தமிழ்**, and **English** with zero mixed-language UI strings.
   - Masked `+94` phone verification, searchable Sri Lankan District/Province selectors (24 Districts, 9 Provinces), and non-destructive 1-tap step navigation across 14 craft and produce categories.
   - Transparent plan comparison (**Free** vs. **Starter** at `Rs 1,500/month` with a 1-month free trial).

2. **5-Step Guided Product Listing ("Your path")**
   - Step-by-step flow: `Add details` → `Check price` → `Improve` → `Review` → `Publish`.
   - Built-in camera/gallery photo guidance and **press-and-hold voice input** for makers uncomfortable typing long descriptions.

3. **International Market Pricing & Actionable Upgrades**
   - **"What it sells for abroad"**: Displays realistic international selling ranges, buyer demand indicators, and comparable marketplace listings.
   - **"Ways to earn more"**: Actionable improvement cards showing estimated local cost versus projected extra earnings in `Rs`.

4. **5-Tab Seller Workspace (`Home`, `Listings`, `Orders`, `Payments`, `Profile`)**
   - Manage published and saved listings with direct marketplace preview links (*View on Etsy* / *View on eBay*).
   - Track orders across `To ship`, `In progress`, and `History` with 6-step status bars and overdue parcel alerts.
   - View earnings, pending balances, bank payout details, and transaction history with `Rs` as primary currency and `USD` as secondary reference (`Rs 330 = USD 1`).

---

## Evaluator Guide: Interactive Demo States

In addition to walking through the primary sign-up and listing flow on [ceylonbridge-export-ejh8.bolt.host](https://ceylonbridge-export-ejh8.bolt.host/), reviewers can trigger **13 built-in states** via the **Demo states** menu:

| Category | Available Demo States |
| :--- | :--- |
| **Plan & Trial States** | `Locked tips (Free)` · `Locked AI listing (Free)` · `Trial: 23 days left` · `Trial: 7 days left` · `Trial: 3 days left` · `Trial ended` |
| **User & Edge Cases** | `Returning user` · `Coming soon category` · `Registration errors` |
| **Order & Payout Simulations** | `Simulate new order` · `Simulate: CeylonBridge received the parcel` · `Simulate: advance order status` · `Simulate: payment sent` |

---

## Research, Accessibility & Usability Validation

### Grounded in Field Research (Round 1 Survey — 28 Producers, 12 Districts)
- **86% (`24/28`)** stated they would or probably would use an international pricing and listing app.
- **82% (`23/28`)** currently price strictly by cost-plus-profit without international market benchmarks.
- **75% (`21/28`)** had never attempted selling on Etsy or eBay (with payment eligibility and account setup blocking those who tried).
- **57% (`16/28`)** identified international shipping and logistics as their primary barrier.

### Accessibility & Context-of-Use Highlights
The UI addresses 16 documented accessibility and contextual constraints detailed in [`SparkX26_S2_NovaX.pdf`](./SparkX26_S2_NovaX.pdf):

| Producer Context | Prototype Design Response |
| :--- | :--- |
| **Mid-range Android devices** | Mobile-first single-column layout, minimum `16px` body text, and `>= 48x48 dp` touch targets |
| **Patchy mobile connectivity** | Lightweight screens, skeleton loading states, offline connectivity banners, and short resumable steps |
| **Multilingual literacy** | Full-script Sinhala, Tamil, and English UI with plain-language Terms & Privacy summaries |
| **Varying digital confidence** | Guided photo prompts, press-and-hold voice input, AI-drafted listings, visible field labels with Sri Lankan format hints (NIC, postal codes), and icon + text status indicators (never color alone) |

### Usability Testing Results
Unassisted usability sessions were conducted with **5 target craft producers at Ape Gama, Battaramulla** (with informed consent and no personal data recorded). **All 5 participants (`5/5`)** completed the end-to-end core journey—signing up, adding a product, reviewing pricing/improvements, and publishing—in an average of **12 minutes**.

---

## Prototype Scope & Current Boundaries

> [!NOTE]
> As a Submission 2 UI/UX prototype, marketplace publishing, order tracking, shipping handovers, and bank payouts run against simulated client-side data.

- **Supported Price-Check Categories:** Full market pricing and improvement simulations are currently modeled for **Batik**, **Crochet**, and **Spices**. Selecting any of the remaining 11 craft categories demonstrates the graceful *"Coming soon"* fallback while still allowing makers to save drafts.
- **Illustrative Figures:** Exchange conversions (`Rs 330 = USD 1`), fee breakdowns, and payout references are illustrative for UX validation prior to Round 3 fee and willingness-to-pay testing.

---

## Design & AI Tooling Disclosure

In accordance with SparkX '26 guidelines (detailed in Section 7 of [`SparkX26_S2_NovaX.pdf`](./SparkX26_S2_NovaX.pdf)):
- **User Research, Product Direction & Validation:** Conducted and authored by **Team NovaX** (field surveys, Ape Gama usability testing, UX refinements, and submission report).
- **AI Assistance:** Claude (Anthropic) assisted with user-flow planning and prompt drafting; Google Stitch supported UI exploration; Bolt's AI agent generated the interactive React prototype from team-authored specifications and iterative reviews.
