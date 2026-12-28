import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";

// ── Online store menus ────────────────────────────────────────────────
//
// Shopify menus nest up to three levels. The schema spells the levels out
// instead of using a recursive type, so clients see the real depth limit.

const menuItemShape = {
  id: z
    .string()
    .optional()
    .describe("ID of an existing item (from get-menus), to keep that item. Omit for new items. Ignored by create-menu."),
  title: z.string().min(1).describe("Link text"),
  type: z
    .enum([
      "ARTICLE",
      "BLOG",
      "CATALOG",
      "COLLECTION",
      "COLLECTIONS",
      "CUSTOMER_ACCOUNT_PAGE",
      "FRONTPAGE",
      "HTTP",
      "METAOBJECT",
      "PAGE",
      "PRODUCT",
      "SEARCH",
      "SHOP_POLICY",
    ])
    .describe(
      "What the item links to. COLLECTION, PAGE, PRODUCT, BLOG, ARTICLE, and SHOP_POLICY need resourceId. " +
        "HTTP needs url. FRONTPAGE is the home page and COLLECTIONS is the list of all collections.",
    ),
  resourceId: z.string().optional().describe("GID of the linked resource, e.g. gid://shopify/Collection/123"),
  url: z.string().optional().describe("Address for HTTP items, e.g. https://example.com or /pages/about-us"),
  tags: z.array(z.string()).optional().describe("Tags that filter a linked collection"),
};

const menuItemLevel3 = z.object(menuItemShape);
const menuItemLevel2 = z.object({ ...menuItemShape, items: z.array(menuItemLevel3).optional() });
export const menuItemSchema = z.object({ ...menuItemShape, items: z.array(menuItemLevel2).optional() });

/** A menu item as the tools accept it and as Shopify returns it. */
export interface MenuItem {
  id?: string;
  title: string;
  type: string;
  resourceId?: string | null;
  url?: string | null;
  tags?: string[];
  items?: MenuItem[];
}

export interface Menu {
  id: string;
  title: string;
  handle: string;
  isDefault: boolean;
  items: MenuItem[];
}

/** Resource types that a menu item must point to by ID. */
const TYPES_NEEDING_RESOURCE = new Set(["ARTICLE", "BLOG", "COLLECTION", "METAOBJECT", "PAGE", "PRODUCT", "SHOP_POLICY"]);

/**
 * Convert menu items to the shape menuCreate / menuUpdate expect. Items read
 * from Shopify carry a url next to their resourceId; only the resourceId is
 * sent back, since url is for items that don't point to a resource.
 */
export function toMenuItemInputs(items: MenuItem[], options: { keepIds: boolean }): Record<string, unknown>[] {
  return items.map((item) => {
    if (TYPES_NEEDING_RESOURCE.has(item.type) && !item.resourceId) {
      throw new Error(`Menu item "${item.title}" has type ${item.type}, so it needs a resourceId`);
    }
    if (item.type === "HTTP" && !item.url) {
      throw new Error(`Menu item "${item.title}" has type HTTP, so it needs a url`);
    }
    return {
      ...(options.keepIds && item.id && { id: item.id }),
      title: item.title,
      type: item.type,
      ...(item.resourceId ? { resourceId: item.resourceId } : item.url ? { url: item.url } : {}),
      ...(item.tags?.length && { tags: item.tags }),
      ...(item.items?.length && { items: toMenuItemInputs(item.items, options) }),
    };
  });
}

/** One menu with all three levels of items. */
export async function fetchMenu(client: GraphQLClient, id: string): Promise<Menu> {
  const query = gql`
    #graphql

    query menuById($id: ID!) {
      menu(id: $id) {
        id
        title
        handle
        isDefault
        items {
          id
          title
          type
          resourceId
          url
          tags
          items {
            id
            title
            type
            resourceId
            url
            tags
            items {
              id
              title
              type
              resourceId
              url
              tags
            }
          }
        }
      }
    }
  `;

  const data = (await client.request(query, { id })) as { menu: Menu | null };
  if (!data.menu) {
    throw new Error(`Menu ${id} not found`);
  }
  return data.menu;
}
