import { z } from "zod";

// ── Metafield owner types ─────────────────────────────────────────────
//
// Shared by the metafield definition tools.

/** Map common underscore aliases to their correct Shopify API enum values */
const OWNER_TYPE_NORMALIZE: Record<string, string> = {
  PRODUCT_VARIANT: "PRODUCTVARIANT",
  DRAFT_ORDER: "DRAFTORDER",
  CART_TRANSFORM: "CARTTRANSFORM",
};

export const metafieldOwnerTypeSchema = z.enum([
  "API_PERMISSION",
  "ARTICLE",
  "BLOG",
  "CART_TRANSFORM",
  "CARTTRANSFORM",
  "COLLECTION",
  "COMPANY",
  "COMPANY_LOCATION",
  "CUSTOMER",
  "DELIVERY_CUSTOMIZATION",
  "DISCOUNT",
  "DRAFT_ORDER",
  "DRAFTORDER",
  "FULFILLMENT_CONSTRAINT_RULE",
  "GIFT_CARD_TRANSACTION",
  "LOCATION",
  "MARKET",
  "MEDIA_IMAGE",
  "ORDER",
  "ORDER_ROUTING_LOCATION_RULE",
  "PAGE",
  "PAYMENT_CUSTOMIZATION",
  "PRODUCT",
  "PRODUCT_VARIANT",
  "PRODUCTVARIANT",
  "SELLING_PLAN",
  "SHOP",
  "VALIDATION",
]);

/** Turn an accepted owner type (including underscore aliases) into Shopify's enum value. */
export function normalizeOwnerType(ownerType: string): string {
  return OWNER_TYPE_NORMALIZE[ownerType] ?? ownerType;
}

export const OWNER_TYPE_NAMING_NOTE =
  "Note: Some Shopify types use concatenated names without underscores " +
  "(PRODUCTVARIANT not PRODUCT_VARIANT, DRAFTORDER not DRAFT_ORDER, CARTTRANSFORM not CART_TRANSFORM). " +
  "Underscore aliases are accepted and normalized automatically.";
