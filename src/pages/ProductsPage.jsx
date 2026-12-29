import { useCategories } from "../hooks/useCategories";
import { pathOf } from "../routes";
import { navigate, useRoute } from "../router";
import ProductGrid from "../components/ProductGrid";
import BasketBuilder from "../components/BasketBuilder";

/** The chosen category lives in the address (/products?c=root), so it can be shared and survives a reload. */
export default function ProductsPage() {
  const c = new URLSearchParams(useRoute().route.search).get("c");
  const category = useCategories().some((x) => x.id === c) ? c : "all";
  const select = (id) => navigate(pathOf("products") + (id === "all" ? "" : `?c=${id}`), { replace: true, quiet: true });
  return (
    <>
      <ProductGrid category={category} onSelect={select} />
      <BasketBuilder />
    </>
  );
}
