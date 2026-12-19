import React from "react";
import { Route, Switch, Router as WouterRouter } from "wouter";
import { Toaster } from "sonner";
import type { InitialSSRData } from "@shared/types";
import ErrorBoundary from "./components/ErrorBoundary";
import { StorefrontProvider } from "./contexts/StorefrontContext";
import Home from "./pages/Home";
import Collections from "./pages/Collections";
import ProductDetail from "./pages/ProductDetail";
import Lookbook from "./pages/Lookbook";
import LookbookDetail from "./pages/LookbookDetail";
import Studios from "./pages/Studios";
import About from "./pages/About";
import Contact from "./pages/Contact";
import {
  FaqPage,
  PrivacyPage,
  ReturnsPage,
  ShippingPage,
  TermsPage,
} from "./pages/InfoPages";
import CartPage from "./pages/CartPage";
import AdminConsole from "./pages/AdminConsole";
import NotFound from "./pages/NotFound";

export function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/collections" component={Collections} />
      <Route path="/collections/:handle" component={Collections} />
      <Route path="/products/:handle" component={ProductDetail} />
      <Route path="/lookbook" component={Lookbook} />
      <Route path="/lookbook/:slug" component={LookbookDetail} />
      <Route path="/studios" component={Studios} />
      <Route path="/about" component={About} />
      <Route path="/faq" component={FaqPage} />
      <Route path="/shipping" component={ShippingPage} />
      <Route path="/returns" component={ReturnsPage} />
      <Route path="/contact" component={Contact} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/terms" component={TermsPage} />
      <Route path="/cart" component={CartPage} />
      <Route path="/admin" component={AdminConsole} />
      <Route path="/admin/:tab" component={AdminConsole} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App({
  initialData,
  ssrPath,
}: {
  initialData?: InitialSSRData | null;
  ssrPath?: string;
}) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <ErrorBoundary>
      <StorefrontProvider initialData={initialData}>
        {ssrPath ? (
          <WouterRouter ssrPath={ssrPath}>
            <AppRoutes />
          </WouterRouter>
        ) : (
          <AppRoutes />
        )}
        {mounted && (
          <Toaster
            position="bottom-left"
            toastOptions={{
              style: {
                background: "#0A0A0A",
                color: "#FFFFFF",
                border: "1px solid #262626",
                borderRadius: "2px",
                fontFamily: "var(--font-sans)",
                fontSize: "13px",
              },
            }}
          />
        )}
      </StorefrontProvider>
    </ErrorBoundary>
  );
}
