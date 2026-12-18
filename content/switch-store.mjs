#!/usr/bin/env node
/**
 * Move the site's content onto a new Shopify store's products.
 *
 * Use after connecting a NEW Shopify store with Sanity Connect (e.g. moving
 * from the dev store to the client's own store). Sanity Connect creates a
 * fresh product document for every product in the new store, so each handle
 * ends up with two documents: the old one (with the photos, specs and
 * descriptions) and the new one (Shopify data only). For every handle this:
 *
 *   1. copies the editorial fields from the old document onto the new one
 *      (only fields the new one doesn't have yet)
 *   2. points anything that referenced the old product (Custom piece
 *      examples, footer/product links) at the new one
 *   3. deletes the old product and its variant documents
 *
 * "Old" = the earlier-created document for that handle, "new" = the latest.
 *
 *   node content/switch-store.mjs           dry run: prints what it would do
 *   node content/switch-store.mjs --apply   writes the changes
 *
 * Disconnect the OLD store in Sanity Connect first, or it may sync the old
 * products back. Needs SANITY_API_WRITE_TOKEN (Editor) in
 * storefront/.env.local or the environment.
 */
import { createClient } from "@sanity/client";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const APPLY = process.argv.includes("--apply");

function loadEnv(file) {
  if (!existsSync(file)) return {};
  const env = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

const env = { ...loadEnv(join(root, "storefront/.env.local")), ...process.env };
const projectId = env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = env.NEXT_PUBLIC_SANITY_DATASET || "production";
const token = env.SANITY_API_WRITE_TOKEN;

if (!projectId) fail("NEXT_PUBLIC_SANITY_PROJECT_ID is missing from storefront/.env.local");
if (!token) {
  fail(
    "SANITY_API_WRITE_TOKEN is missing.\n" +
      "Create an Editor token at sanity.io/manage → API → Tokens and add it to storefront/.env.local",
  );
}

const client = createClient({
  projectId,
  dataset,
  token,
  apiVersion: "2024-10-28",
  useCdn: false,
  perspective: "raw",
});

// Fields Shopify / Sanity Connect own, or Sanity system fields: never copied
const SKIP = new Set(["_id", "_type", "_rev", "_createdAt", "_updatedAt", "store"]);

const products = await client.fetch(
  `*[_type == "product" && !(_id in path("drafts.**")) && !(_id match "dummy-product-*") && defined(store.slug.current)]
    {..., "slug": store.slug.current} | order(_createdAt asc)`,
);

const bySlug = new Map();
for (const p of products) {
  if (!bySlug.has(p.slug)) bySlug.set(p.slug, []);
  bySlug.get(p.slug).push(p);
}

const pairs = [];
const single = [];
for (const [slug, docs] of bySlug) {
  if (docs.length < 2) {
    single.push(slug);
    continue;
  }
  const next = docs[docs.length - 1];
  for (const old of docs.slice(0, -1)) pairs.push({ slug, old, next });
}

if (!pairs.length) {
  console.log(
    `Nothing to move: every handle has one product document (${single.length} handles).\n` +
      "Connect the new store in Sanity Connect and let it sync first.",
  );
  process.exit(0);
}

console.log(`${APPLY ? "Moving" : "Dry run:"} ${pairs.length} product(s) to the new store\n`);

const tx = client.transaction();
const replaceIds = new Map(); // old _id -> new _id

for (const { slug, old, next } of pairs) {
  const fields = {};
  for (const [key, value] of Object.entries(old)) {
    if (SKIP.has(key) || key === "slug") continue;
    const current = next[key];
    const empty =
      current === undefined ||
      current === null ||
      current === "" ||
      (Array.isArray(current) && current.length === 0);
    if (empty && value !== undefined && value !== null) fields[key] = value;
  }
  replaceIds.set(old._id, next._id);
  console.log(
    `  ${slug}\n    ${old._id} -> ${next._id}\n    copies: ${Object.keys(fields).join(", ") || "(nothing new)"}`,
  );
  if (Object.keys(fields).length) tx.patch(next._id, (p) => p.set(fields));
}

// Old products, their drafts and their variants
const oldIds = [...replaceIds.keys()];
const oldStoreIds = pairs.map(({ old }) => old.store?.id).filter(Boolean);
const variants = await client.fetch(
  `*[_type == "productVariant" && store.productId in $ids]._id`,
  { ids: oldStoreIds },
);
const drafts = await client.fetch(`*[_id in $ids]._id`, {
  ids: oldIds.map((id) => `drafts.${id}`),
});
const deleting = new Set([...oldIds, ...drafts, ...variants]);

// Re-point references (published and drafts) from old products to new ones
const referrers = await client.fetch(
  `*[references($ids)]`,
  { ids: oldIds },
);
for (const doc of referrers.filter((d) => !deleting.has(d._id))) {
  const json = JSON.stringify(doc, (key, value) =>
    key === "_ref" && replaceIds.has(value) ? replaceIds.get(value) : value,
  );
  const { _rev, _updatedAt, _createdAt, ...rest } = JSON.parse(json);
  console.log(`  re-point references in ${doc._id} (${doc._type})`);
  tx.createOrReplace(rest);
}

for (const id of deleting) tx.delete(id);
console.log(
  `\n  delete ${oldIds.length} old product(s), ${drafts.length} draft(s), ${variants.length} variant(s)`,
);

if (!APPLY) {
  console.log("\nDry run only. Run again with --apply to write these changes.");
  process.exit(0);
}

await tx.commit({ visibility: "async" });
console.log("\nDone. Check a few product pages and the Custom piece section.");

function fail(message) {
  console.error(message);
  process.exit(1);
}
