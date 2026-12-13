# Robo-Hire — Hong Kong Robot Rental Platform

Next.js (App Router) static-exported website built for **Robo-Hire**, showcasing Hong Kong robot rental services (**Unitree Go2 Pro**, **Microduck Replica**, and **Aloha Mini**) for kindergarten, primary, and secondary school STEAM events, tech exhibitions, and private parties.

## Quick Customization (One Config File)

Edit `src/config/site.ts` to update:
- **Contact details**: `domain`, `whatsappNumber`, `whatsappDisplay`, `email`
- **HKD pricing**: `ratesHkd` (`half-day`, `full-day`, `multi-day`) for each robot and `priceHkd` for each add-on
- **Robot photos**: Replace files in `public/images/`:
  - `public/images/robo-hire-logo.jpg`
  - `public/images/unitree-go2-pro.jpg`
  - `public/images/microduck-replica.jpg`
  - `public/images/aloha-mini.jpg`

Also update the live domain URL in `public/robots.txt` and `public/llms.txt` once connected to your custom domain on Netlify.

## Google SEO & AI Search (GEO) Features Included

- **Static pre-rendered HTML (`output: "export"`)** so Googlebot, GPTBot, ClaudeBot, and PerplexityBot index 100% of content without executing client JS.
- **JSON-LD Structured Data** (`src/components/StructuredData.tsx`): `Organization`, `LocalBusiness`, `Service`, `Product`/`AggregateOffer` for all 3 robots, and `FAQPage`.
- **AI Agent Discovery (`public/llms.txt`)**: Plain-text machine-readable summary of Robo-Hire's fleet, Hong Kong STEAM/exhibition/party services, indicative HKD rates, and FAQs.
- **Crawler-friendly `public/robots.txt`** & **`src/app/sitemap.ts`**.

## Local Development & Netlify Deployment

```bash
npm install
npm run dev      # Start local dev server on http://localhost:3000
npm run build    # Generate static export in ./out (configured in netlify.toml)
```

Deploy to Netlify by connecting this folder/repo — `netlify.toml` is already configured with `command = "npm run build"` and `publish = "out"`.
