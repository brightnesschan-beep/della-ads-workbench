# DELLA Ads Command Center (GitHub Pages)

Dedicated DELLA Ads Executive Overview & Dual Media Buyer Workbenches (**Google Ads** & **Meta Ads**).

- **Data Watermark (PT)**: `2026-12-28` (closed-day common watermark, plus intraday pulse)
- **Architecture**:
  - `01 广告经营总览`: Daily 9-Queue Action Center (scale/loss/zero-conv/low-imp/decline/fatigue/new-terms/OOS-spending/pacing) + 7 Executive Modules + SKU 4-Quadrant Profitability Matrix + Region × Product (BTU) × Weather × Warehouse Stock × Freight × Profit Decision Matrix
  - `02 DELLA Google Ads 工作台`: 12 dedicated views (Overview, Campaigns, PMax, Full Funnel TOF/MOF/BOF, Keywords QS 3-Subcomponents + Abs. Top % + Budget Lost IS & Search Terms, RSA Ad-Level Diagnostics + Non-Brand Performance Breakdown & Weak Copy Inspector, Products, YouTube Video Campaign Mapping & Maintainable Inspiration Library, GMC Feed Performance & Health Diagnostics [5-Bucket Tiering, GMC Price × Real Ad Matrix, 3-Channel Split, Title SEO Audit & Zero-Impression Rescue], Geo & Weather, Landing Pages, Change Audit)
  - `03 DELLA Meta Ads 工作台`: 11 dedicated views (Overview, Campaign/AdSet/Ad, 4-Layer Structural Funnel TOF/MOF/BOF, Maintainable Creative Asset Database, Selling-Point Cross Matrix + PDP & SEO Content Feedback Loop, Video Retention Curves, Creative Fatigue, Custom Audience Package Usage & Targeting Audit, Creative Testing, Scaling Tracker, Dual-Account Change Audit with Before/After Budget Impact & Disapproval Alerts)
- **Security**: All business metrics in `data/della_ads_payload.enc.json` are gzip-compressed and encrypted with AES-256-GCM. Zero plaintext metrics or credentials are stored in this repository. Open with the `#k=<access-key>` fragment URL to unlock locally in the browser.
