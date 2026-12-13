# spotCinema

Open DEPLOY-CLOUDFLARE.md for preview and deployment instructions. This project uses Node.js 24. Run `npm ci` and `npm test` before changing the code. Use `npm run preview` to serve the website locally and `npm run deploy -- --dry-run` to validate the Wrangler deployment without publishing.

Cloudflare Workers serves the static `public/` directory. The GitHub Actions workflow runs the Node snapshot builder, then deploys the static assets. The Express API is available locally through `npm start`.

Preserve the Arabic RTL interface, search in Arabic and English, location filters derived from theaters showing the chosen movie, multi-area selection, browser geolocation, ticket prices, and next-showtime sorting in Cairo time. Treat the snapshot bundled in the archive as preview data. For current showtimes, run the snapshot builder and check its timestamp and upcoming sessions.

Use GitHub repository secrets for Cloudflare deployment. Ask the workspace owner to enter secret values on GitHub.
