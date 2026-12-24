// lib/networks/xml.ts
//
// Reading the networks' XML: one parser set up for all of them, and small
// helpers that turn the parsed tree (unknown data) into checked strings.

import { XMLParser } from "fast-xml-parser";

/** What a parsed XML element is: text, or an object of children and attributes */
export type XmlNode = Record<string, unknown>;

/** Elements that are lists even when a page holds only one of them */
const LIST_ELEMENTS = new Set(["link", "advertiser", "return"]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  // IDs like "0123" or "2119648.30" stay text, not numbers
  parseTagValue: false,
  parseAttributeValue: false,
  // Rakuten Link Locator answers with "ns1:" in every name
  removeNSPrefix: true,
  trimValues: true,
  isArray: (name) => LIST_ELEMENTS.has(name),
});

/** Parses an XML answer; malformed XML throws, as a failed request would */
export function parseXml(xml: string): XmlNode {
  const tree: unknown = parser.parse(xml, true);
  if (!isNode(tree)) throw new Error("The answer is not XML");
  return tree;
}

export function isNode(value: unknown): value is XmlNode {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The child element, if it is an element */
export function child(node: XmlNode, name: string): XmlNode | null {
  const value = node[name];
  return isNode(value) ? value : null;
}

/** The child elements listed in LIST_ELEMENTS, as an array of elements */
export function children(node: XmlNode | null, name: string): XmlNode[] {
  const value = node?.[name];
  return Array.isArray(value) ? value.filter(isNode) : [];
}

/** CJ writes empty fields as the word "null" */
const EMPTY_VALUES = new Set(["", "null"]);

/**
 * The text of a child element, or null when it is missing or empty.
 * An element with attributes (<network id="1">US Network</network>) gives its text.
 */
export function text(node: XmlNode, name: string): string | null {
  const value = node[name];
  const raw = isNode(value) ? value["#text"] : value;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return EMPTY_VALUES.has(trimmed) ? null : trimmed;
}

/** An attribute of the element itself: <links total-matched="258"> → attr(links, "total-matched") */
export function attr(node: XmlNode | null, name: string): string | null {
  const raw = node?.[`@_${name}`];
  return typeof raw === "string" && raw.trim() ? raw.trim() : null;
}

/** A whole number from an element or attribute text; fallback when absent */
export function wholeNumber(value: string | null, fallback: number): number {
  const parsed = value === null ? NaN : Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

/** The text fields of a record, for NormalizedOffer.raw: nested parts and big HTML left out */
export function textFields(
  node: XmlNode,
  skip: ReadonlySet<string> = new Set(),
): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const [name, value] of Object.entries(node)) {
    if (skip.has(name) || typeof value !== "string") continue;
    fields[name] = value;
  }
  return fields;
}
