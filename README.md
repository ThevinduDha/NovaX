# MarketPilot AI

MarketPilot AI is an AI-powered e-commerce pricing and marketplace intelligence project for SparkX ’26. It aims to help sellers analyze comparable products, estimate suitable prices, and make informed listing decisions.

## Problem statement

Sellers often compare listings manually when deciding how much to charge for a product. Differences in condition, variants, and shipping costs can make those comparisons misleading. Asking prices can help establish a range, but they do not guarantee what buyers will pay.

## Proposed solution

MarketPilot AI will use seller-provided product details to surface comparable listings, show the evidence behind an estimated price range, and highlight differences sellers should consider before choosing a listing price.

## Key planned features

- Enter product details such as category, variant, and condition.
- Find and review comparable products and relevant pricing details.
- Estimate a price range and explain the factors that influence it.
- Flag sparse or inconsistent data and summarize findings for the seller’s listing decision.

## Team

| Field | Details |
| --- | --- |
| Team name | `<TeamName>` |
| Team lead | `<Team lead name>` |
| Team members and roles | `<Add names and roles>` |
| Contact | `<Team contact>` |

## Repository structure

```text
sparkx26-marketpilot-ai/
├── README.md
├── .gitignore
├── .env.example
├── docs/
│   ├── submission_1/
│   │   └── .gitkeep
│   ├── submission_2/
│   │   ├── prototype_export/
│   │   │   └── .gitkeep
│   │   └── walkthrough.md
│   └── submission_3/
│       └── .gitkeep
└── src/
    └── .gitkeep
```

## Competition submission roadmap

| Stage | Deliverables | Location | Release tag |
| --- | --- | --- | --- |
| Submission 1 | Project proposal PDF | `docs/submission_1/` | `submission_1` |
| Submission 2 | UI/UX PDF, prototype export, and walkthrough | `docs/submission_2/` | `submission_2` |
| Submission 3 | Audience and market validation PDF | `docs/submission_3/` | `submission_3` |
| Submission 4 | Working prototype source code | `src/` with run instructions in `README.md` | `submission_4` |

- Maintain this single public GitHub repository throughout SparkX ’26. Keep submission documents in their stage-specific folders.
- Create each release tag exactly as listed when that submission is complete.
- Limit each submitted PDF to **5 pages** and replace `TeamName` with the registered team name. Use `SparkX26submission_1_TeamName.pdf`, `SparkX26submission_2_TeamName.pdf`, or `SparkX26submission_3_TeamName.pdf` for the corresponding stage. If a PDF is submitted for stage 4, name it `SparkX26submission_4_TeamName.pdf`.
- Verify that reviewers can access every deliverable without requesting permissions. Check repository downloads and any external prototype links while signed out.
- Keep the prototype runnable on reviewers’ computers using this README, with a run path that works without paid accounts, private credentials, special hardware, or machine-specific configuration.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend and UI/UX prototyping | TBD |
| Application runtime and backend | TBD |
| Marketplace data sources and storage | TBD |
| Pricing and AI approach | TBD |

## Setup and run

The prototype has **not been implemented yet**. Open this repository in VS Code to review the scaffold and submission folders. The scaffold requires no dependency installation, and there is currently no application command to run.

When the prototype is ready, this section will list the required software and versions, installation and run commands, and the steps reviewers can follow to try the pricing workflow. Any sample inputs or configuration needed for that run will be documented here.

## Environment variable configuration

The scaffold requires no environment variables. [`.env.example`](.env.example) provides a template for future configuration. Once the prototype documents which settings it uses, copy the template to `.env` if needed and fill in the documented values locally. Keep credentials and local environment files out of Git.

## Known limitations

- The pricing workflow, comparison interface, and prototype export are pending.
- Marketplace coverage, data access, and pricing accuracy have yet to be established.

## Current development status

**Scaffold ready.** The stage-specific folders and walkthrough template are in place. Submission materials and application development are pending.
