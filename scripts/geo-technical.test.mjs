import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
function loadTs(path, imports = {}) {
  const code = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    fileName: path,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const loaded = { exports: {} };
  new Function("require", "module", "exports", code)(
    (name) => Object.hasOwn(imports, name)
      ? imports[name]
      : name.startsWith("@/") ? () => null : require(name),
    loaded,
    loaded.exports,
  );
  return loaded.exports;
}

const seo = loadTs("../lib/seo.ts");
const articleContent = loadTs("../lib/article-content.ts");
const { SITE_DEFAULTS } = loadTs("../lib/settings.ts");
const pages = [
  ["syllabus", ["syllabus_subjects", "syllabus_downloads"]],
  ["pyq", ["pyqs"]],
  ["resources", ["resources"]],
  ["store", ["products"]],
  ["gallery", ["gallery_items"]],
  ["wall-of-success", ["success_photos"]],
  ["(site)/blogs", ["blog_posts"]],
  ["(site)/current-affairs", ["current_affairs_monthly", "current_affairs_daily"]],
];

for (const [page, tables] of pages) {
  test(`${page} becomes indexable after publishing and never treats unknown availability as empty`, async () => {
    const states = Object.fromEntries(tables.map((table) => [table, false]));
    const { generateMetadata } = loadTs(`../app/${page}/page.tsx`, {
      "@/lib/data": { hasPublishedContent: async (table) => states[table] },
      "@/lib/seo": seo,
    });
    const empty = await generateMetadata();
    assert.deepEqual(empty.robots, { index: false, follow: true });
    assert.match(empty.description, /^No /);
    for (const table of tables) {
      states[table] = true;
      assert.equal((await generateMetadata()).robots.index, true, `${table} alone is sufficient`);
      states[table] = null;
      assert.equal((await generateMetadata()).robots.index, true, `${table} unavailable is not confirmed empty`);
      states[table] = false;
    }
  });
}

test("sitemap uses the preferred host, keeps course pages, and follows the same collection availability rules", async () => {
  const states = Object.fromEntries(pages.flatMap(([, tables]) => tables.map((table) => [table, false])));
  const posts = [];
  const { default: sitemap } = loadTs("../app/sitemap.ts", {
    "@/lib/seo": seo,
    "@/lib/article-content": articleContent,
    "@/lib/data": {
      getPosts: async () => posts,
      getGallery: async () => [],
      getDailyCA: async () => [],
      hasPublishedContent: async (table) => states[table],
    },
  });
  const paths = (entries) => entries.map((entry) => new URL(entry.url).pathname);
  const empty = await sitemap();
  assert.ok(empty.every((entry) => new URL(entry.url).origin === "https://www.medhaup.com"));
  for (const page of ["/", "/course", "/norcet", "/gnm", "/anm", "/jepbn", "/jemscn", "/admission", "/about", "/contact"]) {
    assert.ok(paths(empty).includes(page), `${page} contains useful static information`);
  }
  for (const [page] of pages) {
    assert.ok(!paths(empty).includes(`/${page.replace("(site)/", "")}`));
  }

  states.syllabus_downloads = true;
  states.current_affairs_monthly = true;
  states.pyqs = null;
  states.blog_posts = true;
  posts.push({ slug: "guide", date: "2026-11-01", updatedAt: "2026-12-01", cover: null });
  const published = await sitemap();
  for (const page of ["/syllabus", "/current-affairs", "/pyq", "/blogs", "/blogs/guide"]) {
    assert.ok(paths(published).includes(page));
  }
  assert.equal(published.find((entry) => new URL(entry.url).pathname === "/blogs/guide").lastModified.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(published.find((entry) => new URL(entry.url).pathname === "/current-affairs").lastModified, undefined);

  posts[0].updatedAt = "invalid";
  assert.equal((await sitemap()).find((entry) => new URL(entry.url).pathname === "/blogs/guide").lastModified.toISOString(), "2026-11-01T00:00:00.000Z");
});

test("sitemap dates agree with article metadata across time zones and reject invalid calendar dates", async () => {
  const originalTimezone = process.env.TZ;
  process.env.TZ = "Asia/Kolkata";
  try {
    const { default: sitemap } = loadTs("../app/sitemap.ts", {
      "@/lib/seo": seo,
      "@/lib/article-content": articleContent,
      "@/lib/data": {
        getPosts: async () => [
          { slug: "utc-date", date: "2026-11-01", updatedAt: "2026-12-03 08:15:00" },
          { slug: "invalid-date", date: "2026-02-31", updatedAt: "invalid" },
          { slug: "valid-publication", date: "2026-02-01", updatedAt: "2026-02-31" },
        ],
        getGallery: async () => [],
        getDailyCA: async () => [{ date: "2026-02-31" }],
        hasPublishedContent: async () => true,
      },
    });
    const entries = await sitemap();
    const lastModified = (path) => entries.find((entry) => new URL(entry.url).pathname === path)?.lastModified?.toISOString();
    assert.equal(lastModified("/blogs/utc-date"), "2026-12-03T08:15:00.000Z");
    assert.equal(lastModified("/blogs/invalid-date"), undefined);
    assert.equal(lastModified("/blogs/valid-publication"), "2026-02-01T00:00:00.000Z");
    assert.equal(lastModified("/current-affairs"), undefined);
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
  }
});

test("organization schema follows public contact settings and excludes unset or placeholder profiles", () => {
  const schema = seo.createSiteSchema({
    ...SITE_DEFAULTS,
    phone: "9876543210",
    email: "public-contact@example.test",
    address: "Public office address",
    youtubeUrl: "https://www.youtube.com/@medhaup",
    instagramUrl: "",
    telegramUrl: "javascript:alert(1)",
    channelUrl: "https://whatsapp.com/channel/YOUR_CHANNEL_ID",
  });
  const organization = schema["@graph"].find((item) => item["@type"] === "EducationalOrganization");
  assert.equal(organization["@id"], "https://www.medhaup.com/#organization");
  assert.equal(organization.email, "public-contact@example.test");
  assert.equal(organization.telephone, "+919876543210");
  assert.equal(organization.address, "Public office address");
  assert.deepEqual(organization.sameAs, ["https://www.youtube.com/@medhaup"]);
});

test("page schema describes actual language and uses an ImageObject for the primary image", () => {
  const page = seo.createPageSchema({ path: "/about", name: "About", description: "Team", image: "/arushi.png" })["@graph"][0];
  assert.equal(page.inLanguage, "en-IN");
  assert.deepEqual(page.primaryImageOfPage, { "@type": "ImageObject", url: "https://www.medhaup.com/arushi.png" });
  const bengali = seo.createPageSchema({ path: "/blogs/guide", name: "Guide", description: "Guide", inLanguage: "bn-IN" });
  assert.equal(bengali["@graph"][0].inLanguage, "bn-IN");
});
