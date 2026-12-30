# DELLA Ads Command Center (GitHub Pages)

Dedicated DELLA Ads Executive Overview & Dual Media Buyer Workbenches (**Google Ads** & **Meta Ads**).

- **Data Watermark (PT)**: `2026-12-28` (closed-day common watermark, plus intraday pulse)
- **Architecture**:
  - `01 广告经营总览`: 7 core executive modules + SKU 4-Quadrant Profitability Matrix (linked to Base44 Pricing System & MSKU Cost Workbook) + Region × Product (BTU) × Weather × Warehouse Stock × Freight × Profit Decision Matrix
  - `02 DELLA Google Ads 工作台`: 9 dedicated views (Overview, Campaigns, PMax, Products, Search Terms, Feed/GMC, Geo & Weather, Landing Pages, Change Audit)
  - `03 DELLA Meta Ads 工作台`: 9 dedicated views (Overview, Campaign/AdSet/Ad, Creative Asset Library with live previews & 6-dimension tagging, Selling-Point Cross Matrix, Video Retention Curves, Creative Fatigue, Audience, Creative Testing, Scaling Tracker)
- **Security**: All business metrics in `data/della_ads_payload.enc.json` are gzip-compressed and encrypted with AES-256-GCM. Zero plaintext metrics or credentials are stored in this repository. Open with the `#k=<access-key>` fragment URL to unlock locally in the browser.
