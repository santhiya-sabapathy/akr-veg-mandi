import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { LangProvider, useLang } from "./context/LangContext";
import { StoreProvider } from "./context/StoreContext";
import { CartProvider } from "./hooks/useCart";
import { useSmoothScroll } from "./animations/scrollAnimations";
import { RouterProvider, useRoute } from "./router";
import { ToastProvider } from "./components/ui";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ShoppingBasket from "./components/ShoppingBasket";
import QuickBar from "./components/QuickBar";

/** Menu, footer and basket stay in place while the page between them changes. */
function Site({ children }) {
  const { t } = useLang();
  useSmoothScroll();
  return (
    <>
      <a href="#main" className="fixed top-2 left-2 z-[60] -translate-y-20 rounded-full bg-lime px-5 py-3 font-bold text-forest focus:translate-y-0">{t("skip")}</a>
      <Navbar />
      <main id="main" tabIndex={-1} className="min-h-svh outline-none">{children}</main>
      <Footer />
      <QuickBar />
      <ShoppingBasket />
    </>
  );
}

function CurrentPage() {
  const { t } = useLang();
  const { route, Page } = useRoute();
  const { id, nav } = route;
  useEffect(() => {
    document.title = id === "home" ? t("metaTitle") : `${t(nav || (id === "admin" ? "adminT" : "nfTitle"))} – AKR VEG MANDI`;
  }, [id, nav, t]);
  return id === "admin" ? <Page /> : <Site><Page key={id} /></Site>;
}

export default function App({ first }) {
  return (
    <MotionConfig reducedMotion="user">
      <LangProvider>
        <StoreProvider>
          <CartProvider>
            <ToastProvider>
              <RouterProvider first={first}><CurrentPage /></RouterProvider>
            </ToastProvider>
          </CartProvider>
        </StoreProvider>
      </LangProvider>
    </MotionConfig>
  );
}
