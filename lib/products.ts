export interface Product {
  product_id: string;
  name: string;
  description: string;
  price: number; // in cents
  features: string[];
}

export const products: Product[] = [
  {
    product_id: "prod_vibecodespace_pro_monthly", // Replace with your actual Dodo product ID
    name: "VibeCodeSpace Pro",
    description: "Full access to VibeCodeSpace AI code generation platform",
    price: 21900, // $219.00 in cents
    features: [
      "Unlimited AI code generations",
      "All frameworks supported (React, Next.js, Vue, Svelte, etc.)",
      "Priority support via Discord",
      "Early access to new features",
      "Custom model selection",
      "Export to GitHub",
      "No watermarks",
      "Commercial license",
    ],
  },
];

export function getProductById(productId: string): Product | undefined {
  return products.find((p) => p.product_id === productId);
}
