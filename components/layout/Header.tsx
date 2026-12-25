import HeaderClient from "@/components/layout/HeaderClient";

/**
 * The site header. It reads no data: the store search loads its list on demand
 * (lib/store-index.ts), so pages do not carry every store in their HTML.
 */
export default function Header() {
  return <HeaderClient />;
}
