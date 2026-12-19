import React from "react";
import { CartDrawer } from "./CartDrawer";
import { PredictiveSearchModal } from "./PredictiveSearchModal";
import { StorefrontFooter } from "./StorefrontFooter";
import { StorefrontHeader } from "./StorefrontHeader";
import { VariantQuickViewModal } from "./VariantQuickViewModal";

export function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FFFFFF] text-[#0A0A0A]">
      <StorefrontHeader />
      <main className="flex-1 w-full">{children}</main>
      <StorefrontFooter />
      <CartDrawer />
      <PredictiveSearchModal />
      <VariantQuickViewModal />
    </div>
  );
}
