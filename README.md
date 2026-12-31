# DELLA Ads Command Center (GitHub Pages)

Dedicated DELLA Ads Executive Overview & Dual Media Buyer Workbenches (**Google Ads** & **Meta Ads**).

- **Data Watermark (PT)**: `2026-12-28` (closed-day common watermark, plus intraday pulse)
- **Architecture**:
  - `01 广告经营总览`: Daily 9-Queue Action Center (scale/loss/zero-conv/low-imp/decline/fatigue/new-terms/OOS-spending/pacing) + 7 Executive Modules + SKU 4-Quadrant Profitability Matrix + Region × Product (BTU) × Weather × Warehouse Stock × Freight × Profit Decision Matrix
  - `02 DELLA Google Ads 工作台`: 12 dedicated views (Overview, Campaigns, PMax, Full Funnel TOF/MOF/BOF, Keywords QS 3-Subcomponents + Abs. Top % + Budget Lost IS & Search Terms, RSA Ad-Level Diagnostics & Weak Copy Inspector, Products, YouTube Video Campaign Mapping & Maintainable Inspiration Library, Feed/GMC, Geo & Weather, Landing Pages, Change Audit)
  - `03 DELLA Meta Ads 工作台`: 10 dedicated views (Overview, Campaign/AdSet/Ad, 4-Layer Structural Funnel TOF/MOF/BOF with 28-day stacked trend & naming-vs-targeting drift audit, Maintainable Creative Asset Database, Selling-Point Cross Matrix + PDP & SEO Content Feedback Loop, Video Retention Curves, Creative Fatigue, Custom Audience Package Usage & Targeting Audit [Included/Excluded packages, overlap, Advantage+ spillover, missing-exclusion diagnostics, Interests & Geo], Creative Testing, Scaling Tracker)
- **Security**: All business metrics in `data/della_ads_payload.enc.json` are gzip-compressed and encrypted with AES-256-GCM. Zero plaintext metrics or credentials are stored in this repository. Open with the `#k=<access-key>` fragment URL to unlock locally in the browser.
