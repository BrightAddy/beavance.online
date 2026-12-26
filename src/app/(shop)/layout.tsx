import { BottomBar } from "@/components/bottom-bar";
import { CartRail } from "@/components/cart-rail";
import { CatalogueProvider } from "@/components/catalogue-context";
import { QuickPreview } from "@/components/quick-preview";
import { ShopProvider } from "@/components/shop-context";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ToTop } from "@/components/to-top";
import { loadListings } from "@/lib/load-catalogue";

// Remakes pages at most every 30 seconds, so new stores and items appear without a new release.
export const revalidate = 30;

/** Everything around the shopping pages. */
export default async function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <CatalogueProvider {...await loadListings()}>
      <ShopProvider>
        <SiteHeader />
        {children}
        <SiteFooter />
        <BottomBar />
        <QuickPreview />
        <CartRail />
        <ToTop />
      </ShopProvider>
    </CatalogueProvider>
  );
}
