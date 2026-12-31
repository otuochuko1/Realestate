# RealEstate

A standalone, modern-luxury residential real estate website built with plain HTML, CSS, and JavaScript — no Node.js or build step required. Ready to deploy directly with **GitHub Pages**.

## Features

- **Buy / Rent / All Search & Filtering** — Filter live by listing mode, location or keyword, property type (House, Condo, Apartment), minimum bedrooms, and dynamic price range (adapts automatically between sales and rentals).
- **Quick Filters & Sorting** — One-click pills for property types and Open House listings, removable active filter chips, and sorting (Featured, Price Low/High, Newest Listed, Largest Area).
- **Property Detail Modal** — Click any listing to view architectural details, specs, amenities, agent contact info, and a validated private viewing request form.
- **Featured Neighborhoods** — Click a neighborhood card to filter listings directly to that area.
- **Responsive Design** — Editorial typography (`Cormorant Garamond` + `Plus Jakarta Sans`) and warm neutral palette across desktop, tablet, and mobile viewports.

## Project Structure

```text
.
├── index.html      # Main page markup & property modal shell
├── styles.css      # Responsive warm-luxury design system
├── data.js         # Listings, neighborhoods, and price filter options
├── app.js          # Filtering, sorting, modal, and form logic
├── images/         # Local architectural photography (hero.jpg, prop-1.jpg–prop-6.jpg)
├── .nojekyll       # GitHub Pages static-site flag
├── .gitignore      # Common OS/editor ignores
└── README.md
```

## Run Locally

Open `index.html` directly in any web browser. No installation or build command is needed.

## Push to GitHub & Deploy with GitHub Pages

1. Create a new empty repository on GitHub (e.g., `realestate`).
2. From this folder, run:

```bash
git init
git add .
git commit -m "Initial commit: RealEstate website"
git branch -M main
git remote add origin https://github.com/otuochuko1/Realestate.git
git push -u origin main
```

3. *(Optional)* To publish live for free, go to your repository's **Settings → Pages**, choose **Deploy from a branch**, select `main` / `/ (root)`, and click **Save**.
