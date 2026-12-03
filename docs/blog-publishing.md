# Publishing articles on medhaup

Use **Admin → Blog Posts** to add a draft or edit an existing article. This guide describes the fields and rendering supported by the site; it does not change any published article automatically.

## Before deploying this revision

Apply `cloudflare/d1-worker/migrations/0003_article_metadata.sql` to the content database **before** deploying the application code:

```sh
npm run db:migrate:remote
```

The migration adds optional author, reviewer and language fields. Existing article bodies are preserved. Run this command as part of the authorized deployment process; it has not been run remotely by these changes.

## Write and preview

1. Enter the article title once in **Title**. Bengali titles are supported.
2. Choose a stable **URL Slug** using English letters, numbers and hyphens, for example `anm-gnm-exam-pattern`. An English title can generate the slug automatically. For a Bengali title, enter the slug yourself. Avoid changing the slug of an already published article unless a redirect is also planned.
3. Paste or write the body in **Content**. Blank lines create paragraphs; Markdown adds headings, lists, links and tables. Existing single line breaks remain visible, but the site does not guess which plain-text lines are headings or table rows.
4. Read the **Live article preview** below the editor. It updates while you type and uses the same renderer as the public article. The preview does not save or publish anything.
5. Review the nonblocking **Before publishing** notices. They flag long unbroken text, long articles without headings, and articles without source links. They do not fact-check the article or add sources for you.

Example body structure:

```md
Start with a short answer to the question in the title. Explain the exam year
and which details are confirmed or awaiting an official notice.

## Who this guide is for

Write a short paragraph in the language your readers use.

## What to check

- First practical point
- Second practical point

### A specific question

Answer it directly, then explain any important conditions.

| Topic | What students should check |
| --- | --- |
| Eligibility | The applicable official notice |
| Exam dates | The current official schedule |

## Sources

- [Official notice title](https://official-authority.example/notice)
```

Replace the example URL and text with actual sources. Link readers to the specific notice supporting a claim, not just a generic homepage. Distinguish official requirements from medhaup's preparation advice. Do not fill an unannounced future exam year with dates or rules presented as confirmed.

## Summaries, reading time and language

- **Search summary:** Enter a concise description for article cards and metadata, or leave it blank. On saving a body, the site can derive a short plain-text excerpt. A supplied summary is preserved, so review it when the article changes.
- **Read time:** Enter a positive whole number, or leave it blank/zero to estimate from the body at approximately 200 words per minute. It is an estimate, not a claim about every reader. Public list pages hide missing/zero times until there is a saved value; article pages can calculate a fallback from their body.
- **Article language:** Choose English, Bengali, or Bengali + English to match the body. Auto-detect uses the predominant script as a fallback for existing articles. Review the preview's language label; explicitly choose the correct language for short or mixed-language articles.

## Authorship and dates

- Add **Author name** only when the writer is known. The optional profile link must be an HTTPS page identifying that person.
- Add **Reviewer name** only for a person who actually checked the content. Add the **Last reviewed date** after that review, not simply because the page is being published.
- Blank names and review dates remain blank. The site does not invent credentials or automatically label the organization as the author of an unattributed article.
- **Publish Date** is the original publication date. Keep it when updating an existing post.
- The saved modification timestamp supplies `dateModified`. The article displays an Updated date when that is a different day from publication. A review date is separate from an edit timestamp.

## Publish and verify

Save the draft, then use its status badge to make it LIVE when ready. If editing a LIVE article, saving updates the published content. Check the resulting public URL, especially on mobile:

- The title, excerpt, language, byline and dates are correct.
- Paragraphs, headings and tables are readable.
- Every cited notice opens and matches the claim and exam year.
- Any claimed result, qualification or experience is supported.
- Links to preparation resources or courses are useful in context.

The application refreshes cached public content after saving; allow a short time for the change to appear. This workflow improves content clarity and truthful metadata. It cannot guarantee indexing, search rankings or AI citations.
