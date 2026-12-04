# Publishing articles on medhaup

Use **Admin → Blog Posts** to add a draft or edit an existing article. This guide describes the fields and rendering supported by the site; it does not change any published article automatically.

## Database prerequisite

Existing installations need `cloudflare/d1-worker/migrations/0003_article_metadata.sql` for author, reviewer and language fields. If it has not already been applied, apply pending migrations as part of deployment:

```sh
npm run db:migrate:remote
```

The Markdown editor and image improvements require no additional migration. Existing article bodies are preserved. This change does not run migrations remotely.

## Write and preview

1. Choose **New post**, or edit a post from the list. Enter the article title once in **Post title**. Bengali titles are supported.
2. Choose a stable **URL Slug** using English letters, numbers and hyphens, for example `anm-gnm-exam-pattern`. An English title can generate the slug automatically. For a Bengali title, enter the slug yourself. Avoid changing the slug of an already published article unless a redirect is also planned.
3. Write in **Article body**. Select text and use the toolbar for headings, bold, italic, strikethrough, quotes, lists, checklists, links, code, tables and dividers. Blank lines create paragraphs. Markdown indentation and line breaks are preserved when saving.
4. Switch between **Write**, **Split** and **Preview**, or choose **Preview article** to include the title, summary and cover. Both previews use the public Markdown renderer. Previewing does not save or publish anything. Undo history and pending image/link insertion survive the full article preview.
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

| Topic       | What students should check     |
| ----------- | ------------------------------ |
| Eligibility | The applicable official notice |
| Exam dates  | The current official schedule  |

## Sources

- [Official notice title](https://official-authority.example/notice)
```

Replace the example URL and text with actual sources. Link readers to the specific notice supporting a claim, not just a generic homepage. Distinguish official requirements from medhaup's preparation advice. Do not fill an unannounced future exam year with dates or rules presented as confirmed.

Keyboard shortcuts: **Ctrl/⌘ B** for bold, **Ctrl/⌘ I** for italic, **Ctrl/⌘ K** to insert a link, and **Ctrl/⌘ S** to save. The toolbar also provides Undo and Redo. The list's search and status filters apply to the current page; use Previous/Next to browse other pages.

## Images

- **Cover image:** Upload or drop a file into the cover panel, or enter a public HTTPS/local image URL. Replace and remove controls update the preview; save to apply the change. The post title supplies the cover's alternative text.
- **Inline images:** Place the cursor in the article and choose **Insert image**, or drop/paste an image into the writing area. Upload a file or enter a public HTTPS/local image URL, describe it in **Alt text**, optionally add a caption or credit, then choose **Insert image**. An uploaded image is not in the article until it is inserted.
- Uploads accept JPEG, PNG, WebP and GIF files up to **8 MB**. The server checks the actual image, resizes it and stores WebP. Animated GIFs become still images. Uploads require the existing R2 configuration and browser upload CORS settings.
- Markdown image titles render as captions: `![Describe the image](<https://example.com/photo.jpg> "Caption or credit")`. Reference-style images also work. Raw HTML is not rendered; use Markdown image syntax instead.
- Saving tracks the images actually referenced by Markdown, including reference-style images. Replacing/removing a saved image releases it only when no other post or cover uses it. Images inside code examples are not attached. Save the post after inserting uploads; the dashboard's cleanup action can remove unattached uploads older than a day.
- Missing images show descriptive fallback text. External images remain dependent on the external host. An article may reference up to 20 distinct managed uploads in its body.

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

Use **Save draft** to save privately, then **Publish** when ready. Publishing requires a title, valid slug and nonempty body. **Save changes** updates a published article immediately; **Move to draft** saves the edits and removes it from public view. Publication date is a displayed date, not a scheduled release time. Failed saves leave your edits in the editor, and save controls are disabled during uploads. The panel warns before discarding unsaved edits through its Back button, navigation links, or a page reload.

Check the resulting public URL, especially on mobile:

- The title, excerpt, language, byline and dates are correct.
- Paragraphs, headings and tables are readable.
- Every cited notice opens and matches the claim and exam year.
- Any claimed result, qualification or experience is supported.
- Links to preparation resources or courses are useful in context.

The application refreshes cached public content after saving; allow a short time for the change to appear. This workflow improves content clarity and truthful metadata. It cannot guarantee indexing, search rankings or AI citations.
