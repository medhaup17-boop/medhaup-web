import { getProducts, hasPublishedContent } from "@/lib/data";
import ComingSoon from "@/components/ui/ComingSoon";
import StoreContent from "@/components/sections/store/StoreContent";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, createPageMetadata, createPageSchema } from "@/lib/seo";

export const revalidate = 60;

const title = "ANM/GNM Books, Notes & Mock Test Store";
const description =
  "Shop medhaup ANM/GNM preparation books, printed chapter notes and mock test series. Order study materials for delivery across West Bengal.";

export async function generateMetadata() {
  const hasContent = await hasPublishedContent("products");
  return createPageMetadata({
    title,
    description: hasContent === false ? "No products are currently listed in the medhaup store." : description,
    index: hasContent !== false,
    path: "/store",
    keywords: [
      "ANM GNM books",
      "ANM GNM printed notes",
      "ANM GNM mock test series",
      "ANM GNM study material store",
    ],
  });
}

export default async function StorePage() {
  const products = await getProducts();
  const schema = createPageSchema({
    type: "CollectionPage",
    path: "/store",
    name: `${title} | medhaup`,
    description,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Store", path: "/store" },
    ],
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: product.title,
          description: product.description,
          category: product.category,
          image: product.image.startsWith("http")
            ? product.image
            : absoluteUrl(product.image),
          brand: { "@id": absoluteUrl("/#organization") },
          offers: {
            "@type": "Offer",
            url: absoluteUrl("/store"),
            priceCurrency: "INR",
            price: product.price,
            availability: product.inStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          },
        },
      })),
    },
  });

  if (products.length === 0) {
    return (
      <>
        <ComingSoon
          empty
          title="The medhaup Store"
          message="No products are currently listed. Contact us for information about study materials."
        />
      </>
    );
  }

  return (
    <main>
      <JsonLd data={schema} />
      <StoreContent products={products} />
    </main>
  );
}
