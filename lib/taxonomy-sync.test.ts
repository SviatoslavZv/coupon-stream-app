// lib/taxonomy-sync.test.ts

// Guards the taxonomy that lives in two places: lib/constants/taxonomy.ts and
// the CHECK constraints in the database. If someone changes one and forgets the
// other, this test fails and npm run check stops the commit.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORIES, GENDERS } from "@/lib/constants/taxonomy";

const MIGRATIONS_DIR = join(process.cwd(), "supabase", "migrations");

const MISMATCH =
  "lib/constants/taxonomy.ts and the database checks disagree: " +
  "add a migration that drops and re-adds the taxonomy checks with the new values";

/**
 * The SQL of a check constraint as the newest migration that adds it wrote it:
 * from its name to the next constraint or the end of the statement.
 */
function latestConstraintSql(name: string): string {
  const marker = `add constraint ${name}`;
  const newestFirst = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .reverse();

  for (const file of newestFirst) {
    const sql = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
    const start = sql.lastIndexOf(marker);
    if (start === -1) continue;

    const rest = sql.slice(start + marker.length);
    const end = rest.search(/add constraint|;/);
    return end === -1 ? rest : rest.slice(0, end);
  }

  throw new Error(`No migration adds the constraint ${name}.`);
}

/** Every 'quoted' value of the SQL, sorted: ('a', 'b') → ["a", "b"] */
function quotedValues(sql: string): string[] {
  return [...sql.matchAll(/'([^']+)'/g)].map((match) => match[1]).sort();
}

/** Every ('category', 'subcategory') pair of the SQL as "category / subcategory", sorted */
function quotedPairs(sql: string): string[] {
  return [...sql.matchAll(/\(\s*'([^']+)',\s*'([^']+)'\s*\)/g)]
    .map((match) => `${match[1]} / ${match[2]}`)
    .sort();
}

const codeCategories = CATEGORIES.map((category) => category.slug).sort();
const codeGenders = GENDERS.map((gender) => gender.slug).sort();
const codePairs = CATEGORIES.flatMap((category) =>
  category.subcategories.map((sub) => `${category.slug} / ${sub.slug}`),
).sort();

describe("taxonomy in the code matches the database checks", () => {
  it.each(["coupons_category_known", "guides_category_known"])(
    "%s has the same categories",
    (constraint) => {
      expect(quotedValues(latestConstraintSql(constraint)), MISMATCH).toEqual(
        codeCategories,
      );
    },
  );

  it.each(["coupons_gender_known", "guides_gender_known"])(
    "%s has the same genders",
    (constraint) => {
      expect(quotedValues(latestConstraintSql(constraint)), MISMATCH).toEqual(
        codeGenders,
      );
    },
  );

  it("coupons_subcategory_matches_category has the same pairs", () => {
    expect(
      quotedPairs(latestConstraintSql("coupons_subcategory_matches_category")),
      MISMATCH,
    ).toEqual(codePairs);
  });
});
