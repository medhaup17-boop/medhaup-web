# GEO rollout and content checklist

Prepared 3 December 2026 for medhaup. GEO here means improving discovery and accurate citation in AI-assisted search.

## Implemented in this revision

- Use `https://www.medhaup.com` consistently for canonical URLs, sitemap URLs and structured entity IDs, matching the live apex-to-www redirect.
- Keep confirmed-empty content libraries out of indexing and the sitemap. Publishing an item makes its library eligible again. Syllabus checks both subjects and downloads; current affairs checks both daily and monthly items. An unavailable database is not treated as proof of an empty library.
- Build organization contact details and social links from public site settings.
- Add optional article author, reviewer, review date and language fields, live Markdown preview, source/structure reminders, summary and reading-time fallbacks, and real saved modification dates.
- Correct ANM/GNM subject counts using the cited 2026 WBJEEB bulletin. Keep its reference year explicit on 2027 preparation pages.
- Distinguish the regular 12-month course prices from the CHAMPION until-exam offer without changing prices.

These changes are local source changes. They do not deploy the website, update remote content or create search-console accounts.

## Release order

1. Apply the additive article metadata migration to the existing production D1 database before building/deploying the new web application:

   ```sh
   npm run db:migrate:remote
   ```

   This applies pending migrations, including `0003_article_metadata.sql`. The new public queries need its columns. The migration retains existing article bodies, publication states and dates. If the command fails, resolve it before deploying this revision. No Worker code change is required for this migration.

2. Deploy the Next.js application using the normal release process with its real D1 environment variables. A disconnected local verification build should not be used as the production release artifact.
3. Check an existing article, the admin editor, the homepage and `/course`. Confirm the article body and existing data are still present.
4. Check `/robots.txt`, `/sitemap.xml` and a page's canonical URL. Use the www hostname. Empty libraries should have `noindex, follow`; a library with LIVE content should be indexable and included in the sitemap after cache invalidation.
5. Open a newly published article on mobile and check its title, paragraphs, sources, image, language and dates. Eligibility for indexing does not mean a search engine has already indexed it.

## Uploads today, in priority order

| Priority | What to publish                                         | What to check                                                                                                                                                                                                                   |
| -------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | Syllabus guides and available PYQs                      | Real working PDFs, correct exam/year, descriptive titles, source or provenance, and answer keys only where available. Keep publisher-supplied subject reference counts separate from verified exam weightage.                   |
| 2        | Repair the existing WBPSC veterinary pharmacist article | Add real Markdown headings, paragraphs and tables, replace pasted citation markers with links to the actual official notices, and check each date and eligibility claim. Save a useful search summary and verify the read time. |
| 3        | Core ANM/GNM preparation guides                         | Answer a specific student question first; add useful explanation, examples and official sources. State which rules are confirmed and which future-cycle details await a bulletin.                                               |
| 4        | Current affairs and free resources                      | Put the relevant month/date and language in each record. Publish only files students can actually open.                                                                                                                         |
| 5        | Genuine educator and student evidence                   | Add known authors/reviewers and accurate profile information. Publish student photos/results only with appropriate permission and factual descriptions.                                                                         |

Use [the article publishing guide](./blog-publishing.md) for Markdown examples and the new fields. Save drafts, review them, then make them LIVE. Empty libraries become eligible for indexing automatically when content is published; no code change is needed.

For Bengali articles, keep the Bengali title and body and enter a short Latin-letter URL slug. Choose the actual article language. Separate translated URLs and `hreflang` are future work only if full translations are created.

## Next checks after content is live

- Verify the site in Google Search Console and Bing Webmaster Tools. Submit `https://www.medhaup.com/sitemap.xml`, inspect representative published URLs, and resolve indexing/canonical errors.
- Check hosting/CDN logs and bot protection for legitimate search crawlers. The app's robots rules already allow public crawling. For ChatGPT search, verify OAI-SearchBot access; GPTBot training controls are independent. See [OpenAI's crawler documentation](https://developers.openai.com/api/docs/bots).
- Confirm the applicable official NORCET bulletin before updating its stage-specific question counts and timings. This revision does not treat an older bulletin as proof of current rules. Recheck ANM/GNM against the applicable 2027 bulletin when available.
- Review actual course offerings, access periods, payment schedules and public contact/social settings for consistency. Structured data mirrors the site; it cannot establish a business policy.
- Record a baseline of indexed pages, search clicks, AI referrals and enquiry conversions. Review trends after several weeks of published content. A small fixed set of English/Bengali student questions can help spot wrong AI descriptions, but individual AI answers fluctuate and are not a ranking score.
- Expand content from real student questions and documented teaching expertise. Keep sources and review dates current when facts change. Add useful links between related articles, course pages and available resources.

Google's [generative AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) continues to emphasize crawlable, useful, trustworthy content. No special AI schema or `llms.txt` file is required for Google's AI features. Citation and ranking improvements must be measured after publication; the technical changes alone do not guarantee them.
