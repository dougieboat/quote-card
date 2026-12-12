# quote-card

A rotating quote card for GitHub profile READMEs and websites. It serves an SVG with 292 hand-picked quotes about data science, statistics, AI and agents, persistence and grit, growth mindset, work, faith, standing out, knowledge, feedback, and friendship.

- **Rotates by itself.** While the page is open, the card shows a new quote every 10 minutes (you can change this). Dots show which quote you are on, and a thin bar fills up until the next one.
- **New quotes on every refresh.** Each request picks a fresh random set.
- **Fits light and dark themes.** It uses a soft, see-through card, or no background at all.
- **Free to use.** Anyone can embed it.

## Use it

Live at **[dougieboat-quotes.vercel.app](https://dougieboat-quotes.vercel.app)**.

In a GitHub README, use `<picture>` so the colours follow the reader's GitHub theme:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://dougieboat-quotes.vercel.app/api/quote?theme=dark"/>
  <img src="https://dougieboat-quotes.vercel.app/api/quote?theme=light" alt="Rotating quote"/>
</picture>
```

On a website, `theme=auto` follows the visitor's system theme:

```html
<img src="https://dougieboat-quotes.vercel.app/api/quote" alt="Rotating quote"/>
```

## Options

| Parameter | Default | What it does |
|---|---|---|
| `interval` | `10` | Minutes between quotes. Decimals allowed (min `0.1`). `0` shows one fixed quote. |
| `count` | `6` | Quotes the card cycles through before the next refresh (1 to 24). |
| `category` | all | Comma-separated topics: `data`, `statistics`, `ai`, `persistence`, `growth`, `work`, `faith`, `uniqueness`, `knowledge`, `feedback`, `friendship`. Source types also work: `film`, `tv`, `book`, `scripture`, `proverb`, `person`. |
| `theme` | `auto` | `light`, `dark`, or `auto` (follows the system theme). |
| `bg` | `card` | `card` for a soft tinted card, `transparent` for none. |
| `width` | `600` | Card width in pixels (320 to 1000). |
| `id` | none | Show one specific quote by its number. |
| `format` | `svg` | `json` returns the chosen quotes as data. |

Example: faith and persistence quotes, changing every 30 minutes, with no background:

```
/api/quote?category=faith,persistence&interval=30&bg=transparent
```

## About the quotes

Quotes are in [`data/quotes.js`](data/quotes.js). When a quote is commonly credited to someone but that credit is disputed, the card says "attributed to". Bible verses are quoted from the King James Version, which is in the public domain. If you spot a wrong wording or credit, open an issue.

## Run it locally

```bash
npm run dev    # http://localhost:3000/api/quote  and  /preview
npm test       # sanity checks on the data and the SVG
```

It needs Node 18 or later and has no dependencies. It deploys to Vercel as-is: `api/quote.js` becomes the `/api/quote` endpoint.

## License

Code: MIT (see [LICENSE](LICENSE)). Quotes belong to their authors and are shown short, with credit.
