export interface NavLink {
  href: string;
  label: string;
  // Prefix of the section's detail pages: the menu item is highlighted on them too
  activePrefix?: string;
}

export const NAV_LINKS: readonly NavLink[] = [
  { href: "/stores", label: "All Stores", activePrefix: "/store/" },
  { href: "/categories", label: "Categories", activePrefix: "/category/" },
  { href: "/brands", label: "Brands", activePrefix: "/brand/" },
  { href: "/guides", label: "Guides", activePrefix: "/guides/" },
  { href: "/sales-calendar", label: "Calendar" },
];
