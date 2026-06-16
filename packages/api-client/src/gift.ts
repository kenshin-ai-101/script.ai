import { laperApi } from "./client";

export type GiftCardType = 1 | 2;

export const GIFT_CARD_PRODUCT_NAMES: Record<GiftCardType, string> = {
  1: "Gift Card - 6 Months",
  2: "Gift Card - 1 Year",
};

export type SubscriptionProduct = {
  name: string;
  price_id?: string;
  price?: number;
  tier?: string;
  interval?: string;
};

export type GiftCardPurchase = {
  id: string;
  code: string;
  coupon_label?: string;
  amount?: number;
  created_at?: string;
  beneficiary_email?: string | null;
  used?: boolean;
};

export async function listSubscriptionProducts(): Promise<SubscriptionProduct[]> {
  return laperApi.get<SubscriptionProduct[]>("subscription/list");
}

export async function listGiftCardPurchases(): Promise<GiftCardPurchase[]> {
  const data = await laperApi.get<{ coupon_codes?: GiftCardPurchase[] }>(
    "coupons/purchase/list",
  );
  return data.coupon_codes ?? [];
}

export async function purchaseGiftCard(type: GiftCardType): Promise<void> {
  const name = GIFT_CARD_PRODUCT_NAMES[type];
  const products = await listSubscriptionProducts();
  const product = products.find((p) => p.name === name);
  if (!product?.price_id) {
    throw new Error(`Gift card product not found: ${name}`);
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://laper.ai";
  const path =
    typeof window !== "undefined" ? window.location.pathname : "/";
  const successUrl = `${origin}${path}?giftCard=true`;

  const checkout = await laperApi.post<{ url?: string }>(
    "subscription/checkout",
    {
      price_id: product.price_id,
      success_url: successUrl,
    },
  );

  if (!checkout.url) {
    throw new Error("Could not create checkout session");
  }

  if (typeof window !== "undefined") {
    window.location.href = checkout.url;
  }
}
