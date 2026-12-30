export interface NavLinkItem {
  href: string;
  label: string;
  authOnly?: boolean;
  ownerOnly?: boolean;
}

/**
 * Single shared navigation configuration used by the desktop header,
 * mobile navigation drawer, and footer so labels never drift.
 */
export const PRIMARY_NAV: NavLinkItem[] = [
  { href: "/", label: "Create" },
  { href: "/voices", label: "Voices" },
  { href: "/dashboard", label: "Projects", authOnly: true },
  { href: "/pricing", label: "Pricing" },
  { href: "/settings", label: "Admin", ownerOnly: true },
];

export const FOOTER_INFO_LINKS: NavLinkItem[] = [
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function getVisibleNavItems(opts: {
  isSignedIn: boolean;
  isOwner: boolean;
}): NavLinkItem[] {
  return PRIMARY_NAV.filter((item) => {
    if (item.ownerOnly && !opts.isOwner) return false;
    if (item.authOnly && !opts.isSignedIn) return false;
    return true;
  });
}
