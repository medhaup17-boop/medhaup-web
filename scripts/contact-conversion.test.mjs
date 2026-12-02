import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const CONVERSION = "AW-18607012445/D3orCPaztsMdEN30wahF";
const GA_ID = "G-CONTACTTEST";

// Run the real component handler and analytics module with isolated browser
// globals. All fetch calls are intercepted here; these tests never send leads.
function createLoader(overrides, browser) {
  const cache = new Map();
  function load(path) {
    const filename = resolve(path);
    if (cache.has(filename)) return cache.get(filename).exports;
    const loaded = { exports: {} };
    cache.set(filename, loaded);
    const code = ts.transpileModule(readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText;
    const localRequire = (name) => {
      if (Object.hasOwn(overrides, name)) return overrides[name];
      if (name.startsWith(".") || name.startsWith("@/")) {
        const base = name.startsWith("@/")
          ? resolve(name.slice(2))
          : resolve(dirname(filename), name);
        return load(existsSync(`${base}.ts`) ? `${base}.ts` : `${base}.tsx`);
      }
      return require(name);
    };
    new Function("require", "module", "exports", ...Object.keys(browser), code)(
      localRequire,
      loaded,
      loaded.exports,
      ...Object.values(browser),
    );
    return loaded.exports;
  }
  return load;
}

function findElement(node, predicate) {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = findElement(child, predicate);
      if (match) return match;
    }
    return undefined;
  }
  return predicate(node) ? node : findElement(node.props?.children, predicate);
}

function textContent(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textContent).join("");
  return node && typeof node === "object" ? textContent(node.props?.children) : "";
}

function harness(options = {}) {
  const calls = [];
  const requests = [];
  const hooks = [];
  let hookIndex = 0;
  let nextId = 0;
  let resetCount = 0;
  const recordTag = (...args) => calls.push(args);
  const window = {
    location: { pathname: "/contact" },
    gtag: Object.hasOwn(options, "gtag") ? options.gtag : recordTag,
  };
  const crypto = {
    randomUUID: () => `00000000-0000-4000-8000-${String(++nextId).padStart(12, "0")}`,
  };
  const form = {
    fields: {
      name: "Test student",
      email: "student@example.test",
      phone: "0000000000",
      message: "A private enquiry that must not reach analytics",
    },
    reset: () => { resetCount += 1; },
  };
  const browser = {
    window,
    process: { env: { NEXT_PUBLIC_GA_ID: options.gaId } },
    crypto,
    FormData: class extends FormData {
      constructor(element) {
        super();
        for (const [key, value] of Object.entries(element.fields)) this.append(key, value);
      }
    },
    fetch: async (url, init) => {
      requests.push({ url, ...init });
      return options.fetch
        ? options.fetch(url, init)
        : Response.json({ success: true });
    },
  };
  const load = createLoader({
    react: {
      useState(initial) {
        const index = hookIndex++;
        if (!Object.hasOwn(hooks, index)) hooks[index] = initial;
        return [hooks[index], (value) => { hooks[index] = value; }];
      },
      useRef(initial) {
        const index = hookIndex++;
        if (!Object.hasOwn(hooks, index)) hooks[index] = { current: initial };
        return hooks[index];
      },
    },
    "next/link": { __esModule: true, default: "a" },
    "framer-motion": { motion: new Proxy({}, { get: (_, tag) => tag }) },
    "@/components/provider/SiteProvider": {
      useSite: () => ({
        whatsapp: { chatUrl: "https://wa.me/0000000000" },
        phoneDisplay: "Test phone",
        callingHours: "Test hours",
        phoneHref: "tel:0000000000",
        email: "contact@example.test",
        emailHref: "mailto:contact@example.test",
      }),
    },
    "@/lib/attribution": {
      appendAttributionToFormData: (data) => data.set("utm_source", "test_campaign"),
      getAttributionEventParams: () => ({ utm_source: "test_campaign" }),
    },
  }, browser);
  const analytics = load("lib/analytics.ts");
  const Component = load("components/sections/contact/ContactPageContent.tsx").default;
  function render() {
    hookIndex = 0;
    return Component();
  }
  const initialTree = render();
  const onSubmit = findElement(initialTree, (node) => node.type === "form").props.onSubmit;
  return {
    analytics, calls, requests, window, crypto, recordTag, render, initialTree,
    submit: () => onSubmit({ preventDefault() {}, currentTarget: form }),
    conversions: () => calls.filter(([, event]) => event === "conversion"),
    get resetCount() { return resetCount; },
  };
}

test("accepted contact enquiry sends one Ads conversion without GA, using the submitted opaque ID", async () => {
  const h = harness();
  assert.deepEqual(h.calls, [], "rendering the contact page is not a conversion");
  await h.submit();

  assert.equal(h.requests.length, 1);
  const request = h.requests[0];
  assert.equal(request.url, "https://api.web3forms.com/submit");
  assert.equal(request.method, "POST");
  assert.equal(request.body.get("form_type"), "contact");
  assert.equal(request.body.get("utm_source"), "test_campaign");
  const submissionId = request.body.get("submission_id");
  assert.match(submissionId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.deepEqual(h.calls, [["event", "conversion", {
    send_to: CONVERSION,
    transaction_id: submissionId,
  }]], "Ads receives the conversion destination and opaque ID only");
  assert.equal(h.resetCount, 1);
  const tree = h.render();
  assert.equal(findElement(tree, (node) => node.type === "form"), undefined);
  assert.match(textContent(tree), /Message sent!/);
  assert.equal(h.conversions().length, 1, "rendering success does not send another conversion");
});

test("GA funnel events stay routed to GA and do not trigger Ads conversions", async () => {
  const h = harness({ gaId: GA_ID });
  assert.deepEqual(h.calls, []);
  h.analytics.trackGAEvent("page_view");
  h.analytics.trackBeginCheckout({ currency: "INR", value: 100, items: [], checkout_type: "whatsapp_store" });
  assert.equal(h.conversions().length, 0);
  assert.ok(h.calls.every(([, , params]) => params.send_to === GA_ID));

  await h.submit();
  assert.equal(h.conversions().length, 1);
  assert.deepEqual(h.calls.find(([, event]) => event === "generate_lead"), ["event", "generate_lead", {
    page_path: "/contact",
    utm_source: "test_campaign",
    lead_type: "contact_form",
    send_to: GA_ID,
  }]);
});

const failures = [
  ["HTTP failure even with success=true", () => Response.json({ success: true }, { status: 500 })],
  ["rejected submission", () => Response.json({ success: false })],
  ["truthy non-boolean success", () => Response.json({ success: "true" })],
  ["missing success", () => Response.json({})],
  ["null response body", () => Response.json(null)],
  ["malformed JSON", () => new Response("not JSON")],
  ["network failure", () => { throw new Error("Simulated network failure"); }],
];

for (const [name, fetch] of failures) {
  test(`${name} does not report a lead or Ads conversion`, async () => {
    const h = harness({ gaId: GA_ID, fetch });
    await h.submit();
    assert.deepEqual(h.calls, []);
    assert.equal(h.resetCount, 0);
    const tree = h.render();
    assert.ok(findElement(tree, (node) => node.type === "form"));
    assert.equal(findElement(tree, (node) => node.type === "button" && node.props.type === "submit").props.disabled, false);
  });
}

test("a second submit while pending is ignored, and a rejected request can be retried", async () => {
  let resolveFirst;
  let attempts = 0;
  const firstResponse = new Promise((resolve) => { resolveFirst = resolve; });
  const h = harness({ fetch: () => ++attempts === 1 ? firstResponse : Response.json({ success: true }) });
  const pending = h.submit();
  await h.submit();
  assert.equal(h.requests.length, 1);
  assert.equal(findElement(h.render(), (node) => node.type === "button" && node.props.type === "submit").props.disabled, true);
  assert.deepEqual(h.calls, []);

  resolveFirst(Response.json({ success: false }));
  await pending;
  await h.submit();
  assert.equal(h.requests.length, 2);
  assert.equal(h.conversions().length, 1);
  assert.notEqual(h.requests[0].body.get("submission_id"), h.requests[1].body.get("submission_id"));
  assert.equal(h.conversions()[0][2].transaction_id, h.requests[1].body.get("submission_id"));
  assert.equal(h.resetCount, 1);
});

test("a setup exception releases the submission guard so a later attempt can succeed", async () => {
  const h = harness();
  const randomUUID = h.crypto.randomUUID;
  h.crypto.randomUUID = () => { throw new Error("Simulated crypto failure"); };
  await h.submit();
  assert.equal(h.requests.length, 0);
  assert.deepEqual(h.calls, []);
  h.crypto.randomUUID = randomUUID;
  await h.submit();
  assert.equal(h.requests.length, 1);
  assert.equal(h.conversions().length, 1);
});

test("conversion helper deduplicates each ID and ignores unusable IDs", () => {
  const h = harness();
  for (const id of ["", "   ", "x".repeat(65)]) h.analytics.trackContactConversion(id);
  h.analytics.trackContactConversion("enquiry-one");
  h.analytics.trackContactConversion(" enquiry-one ");
  h.analytics.trackContactConversion("enquiry-two");
  assert.deepEqual(h.conversions().map(([, , params]) => params.transaction_id), ["enquiry-one", "enquiry-two"]);
});

for (const [name, gtag] of [
  ["missing", undefined],
  ["throwing", () => { throw new Error("Simulated blocked tracking tag"); }],
]) {
  test(`${name} tracking does not break successful submissions or consume the deduplication ID`, async () => {
    const h = harness({ gaId: GA_ID, gtag });
    await h.submit();
    assert.equal(h.resetCount, 1);
    assert.match(textContent(h.render()), /Message sent!/);
    assert.deepEqual(h.calls, []);

    h.window.gtag = h.recordTag;
    const submissionId = h.requests[0].body.get("submission_id");
    h.analytics.trackContactConversion(submissionId);
    h.analytics.trackContactConversion(submissionId);
    assert.equal(h.conversions().length, 1);
  });
}
