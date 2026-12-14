# SolarRoof — Solar Potential Calculator

A responsive web app that estimates rooftop solar capacity, monthly generation, bill savings, installation cost, payback and avoided CO₂.

## Run locally
```bash
npm install
npm run dev
```
Open the Vite localhost URL shown in the terminal.

## Build
```bash
npm run build
npm run preview
```

## Deploy to Vercel
1. Upload this project to a GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Framework preset: Vite.
4. Build command: `npm run build`
5. Output directory: `dist`
6. Deploy. No API key or environment variables are required.

## How calculations work
- Estimated usable roof area = total roof area × usable-area percentage.
- Panel count = floor(usable area ÷ panel footprint).
- DC capacity = panel count × panel wattage.
- Monthly energy = capacity (kW) × peak-sun-hours/day × 30 × performance ratio.
- Savings = estimated monthly generation × electricity tariff.
- Simple payback = estimated installation cost ÷ annual bill savings.

Weather solar data is optionally fetched from the public Open-Meteo geocoding and forecast APIs. If unavailable, the user can use or edit the sunlight-hours assumption manually.

## Important limitations
This is a preliminary educational estimate, not a site survey or installer quote. Roof shading, tilt, azimuth, structural condition, local regulations, inverter clipping, seasonal variation and utility export rules can materially change results. The CO₂ estimate uses an editable illustrative grid factor. Validate all assumptions with a qualified solar installer before making a purchase decision.
