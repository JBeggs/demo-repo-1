"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ShoppingBag } from "lucide-react";
import type { SiteConfig } from "@/lib/site-config";
import { StoreBrandLogo } from "@/components/storefront/house/store-brand-logo";
import { CartButton, CartDrawer } from "@/components/cart/cart-drawer";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { StorefrontAccountNav } from "@/components/storefront/storefront-account-nav";
import { AnnouncementBar } from "@/components/storefront/house/announcement-bar";
import { StorefrontProductSearch } from "@/components/storefront/storefront-product-search";
import {
  aboutPageEnabled,
  articlesPromoEnabled,
} from "@/lib/storefront/storefront-site";
import { cn } from "@/lib/utils";
import type { StorefrontNavId } from "@/components/storefront/storefront-frame";
import { useTheme } from "@/components/theme/theme-provider";
import { brandLinkColor } from "@/lib/theme/brand-ui";
import { useCart } from "@/components/cart/cart-provider";
import { isStorefrontManagerHubPath } from "@/lib/storefront/storefront-manager-hub-path";
import { STOREFRONT_TAP_LINK_CLASS } from "@/lib/storefront/storefront-layout";
import { sfString, storefrontLang } from "@/lib/i18n/storefront-ui";

export function HouseHeader({
  config,
  activeNav,
  hasArticles,
  cartEnabled: cartOnProp,
}: {
  config: SiteConfig;
  activeNav?: StorefrontNavId;
  hasArticles?: boolean;
  cartEnabled?: boolean;
}) {
  const brandColor = config.brandColor || "#3B82F6";
  const { resolvedDark } = useTheme();
  const navAccent = brandLinkColor(brandColor, resolvedDark);
  const cartOn = cartOnProp === true;
  const { itemCount } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname() || "/";
  const showProductSearch = !isStorefrontManagerHubPath(pathname);
  const showArticles = articlesPromoEnabled(config) && hasArticles;
  const showAbout = aboutPageEnabled(config);
  const lang = storefrontLang(config);

  const navItems: { href: string; label: string; id: StorefrontNavId }[] = [
    { href: "/", label: sfString(lang, "navHome"), id: "home" },
    { href: "/shop", label: sfString(lang, "navProducts"), id: "shop" },
  ];
  if (showArticles)
    navItems.push({
      href: "/blog",
      label: sfString(lang, "navArticles"),
      id: "blog",
    });
  if (showAbout)
    navItems.push({
      href: "/about",
      label: sfString(lang, "navAbout"),
      id: "about",
    });

  return (
    <>
      {/* Announcement/utility bar sits in normal flow above the header — never inside the sticky
        header, so it can't cover page content. Phones get a non-sticky header (md+ stays sticky). */}
      <AnnouncementBar config={config} />
      <header
        data-testid="storefront-header"
        className="relative z-50 border-b border-[var(--border)] bg-[var(--surface)] shadow-sm md:sticky md:top-0"
      >
        <div className="mx-auto max-w-6xl px-4 py-3 md:py-4">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="flex min-w-0 items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded-lg"
            >
              <StoreBrandLogo
                src={config.logoUrl}
                name={config.name}
                brandColor={brandColor}
                variant="header"
                className="h-10 w-10 md:h-12 md:w-12"
                monogramClassName="h-10 w-10 md:h-12 md:w-12"
              />
              <div className="min-w-0">
                <p className="line-clamp-2 text-base font-semibold leading-snug text-[var(--foreground)] md:text-xl">
                  {config.name}
                </p>
                {config.tagline ? (
                  <p className="truncate text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--muted)] md:text-xs">
                    {config.tagline}
                  </p>
                ) : null}
              </div>
            </Link>

            <DesktopHeaderNav
              navItems={navItems}
              activeNav={activeNav}
              navAccent={navAccent}
              brandColor={brandColor}
              cartOn={cartOn}
              itemCount={itemCount}
              setCartOpen={setCartOpen}
              lang={config.preferredLanguage}
            />

            <HouseMobileActions
              cartOn={cartOn}
              brandColor={brandColor}
              itemCount={itemCount}
              menuOpen={menuOpen}
              setMenuOpen={setMenuOpen}
              setCartOpen={setCartOpen}
            />
          </div>

          {showProductSearch ? (
            <div
              data-testid="storefront-header-search-row"
              className="mt-3 w-full min-w-0 md:mt-4 md:flex md:justify-center"
            >
              <StorefrontProductSearch
                className="w-full md:max-w-xl lg:max-w-2xl"
                inputId="storefront-header-search"
                showSubmitButton={false}
                lang={config.preferredLanguage}
              />
            </div>
          ) : null}
        </div>

        {menuOpen && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                    activeNav === item.id &&
                      "bg-[var(--accent-soft)] font-semibold",
                  )}
                  style={
                    activeNav === item.id ? { color: navAccent } : undefined
                  }
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 space-y-3 border-t border-[var(--border)] pt-3">
                <StorefrontAccountNav
                  brandColor={brandColor}
                  inline
                  lang={config.preferredLanguage}
                  onNavigate={() => setMenuOpen(false)}
                />
                <div className="flex items-center gap-3">
                  <ThemeToggle />
                  {cartOn && (
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                      onClick={() => {
                        setMenuOpen(false);
                        setCartOpen(true);
                      }}
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Cart
                      {itemCount > 0 ? ` (${itemCount})` : ""}
                    </button>
                  )}
                </div>
              </div>
            </nav>
          </div>
        )}

        {cartOn && (
          <CartDrawer
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            brandColor={brandColor}
          />
        )}
      </header>
    </>
  );
}

function DesktopHeaderNav({
  navItems,
  activeNav,
  navAccent,
  brandColor,
  cartOn,
  itemCount,
  setCartOpen,
  lang,
}: {
  navItems: { href: string; label: string; id: StorefrontNavId }[];
  activeNav?: StorefrontNavId;
  navAccent: string;
  brandColor: string;
  cartOn: boolean;
  itemCount: number;
  setCartOpen: (v: boolean) => void;
  lang?: string | null;
}) {
  return (
    <div className="hidden items-center gap-3 md:flex lg:gap-4">
      <nav className="flex shrink-0 items-center gap-4 lg:gap-5">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              STOREFRONT_TAP_LINK_CLASS,
              "text-sm font-medium transition-colors",
              activeNav === item.id
                ? "text-[var(--foreground)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)]",
            )}
            style={activeNav === item.id ? { color: navAccent } : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <StorefrontAccountNav
        brandColor={brandColor}
        className="shrink-0"
        lang={lang}
      />
      <ThemeToggle className="shrink-0" />
      {cartOn && (
        <CartButton
          brandColor={brandColor}
          itemCount={itemCount}
          onOpen={() => setCartOpen(true)}
        />
      )}
    </div>
  );
}

function HouseMobileActions({
  cartOn,
  brandColor,
  itemCount,
  menuOpen,
  setMenuOpen,
  setCartOpen,
}: {
  cartOn: boolean;
  brandColor: string;
  itemCount: number;
  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;
  setCartOpen: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2 md:hidden">
      {cartOn && (
        <button
          type="button"
          aria-label="Open cart"
          className="relative flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          onClick={() => setCartOpen(true)}
        >
          <ShoppingBag className="h-5 w-5" style={{ color: brandColor }} />
          {itemCount > 0 ? (
            <span
              className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-[var(--surface)]"
              style={{ backgroundColor: brandColor }}
            >
              {itemCount}
            </span>
          ) : null}
        </button>
      )}
      <button
        type="button"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
    </div>
  );
}
