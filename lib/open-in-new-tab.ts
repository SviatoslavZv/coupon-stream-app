// lib/open-in-new-tab.ts

/**
 * Opens a URL in a new tab from a click handler. The opened page gets no access
 * back to our tab (opener = null), the same protection as rel="noopener".
 * Used for affiliate buttons: the URL is not an <a href>, so crawlers don't follow it.
 */
export function openInNewTab(url: string): void {
  const newTab = window.open(url, "_blank");
  if (newTab) {
    newTab.opener = null;
  }
}
