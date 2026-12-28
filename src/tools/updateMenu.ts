import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { fetchMenu, menuItemSchema, toMenuItemInputs } from "../lib/menus.js";
import { normalizeGid } from "../lib/normalize.js";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for updateMenu
const UpdateMenuInputSchema = z.object({
  menuId: z.string().min(1).describe("The menu ID (e.g. gid://shopify/Menu/123 or just 123)"),
  title: z.string().min(1).optional().describe("New name shown in the Shopify admin"),
  handle: z.string().min(1).optional().describe("New identifier. Default menus can't change theirs."),
  items: z
    .array(menuItemSchema)
    .optional()
    .describe(
      "The complete new list of items, nested up to three levels. Items left out are removed from the menu. " +
        "Omit this to keep the current items.",
    ),
});

type UpdateMenuInput = z.infer<typeof UpdateMenuInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const updateMenu = {
  name: "update-menu",
  description:
    "Update an online store navigation menu. Changes to a menu the live theme uses show to shoppers right away. " +
    "Returns the menu before and after, so the previous items can be restored.",
  schema: UpdateMenuInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: UpdateMenuInput) => {
    try {
      const id = normalizeGid("Menu", input.menuId);
      if (!input.title && !input.handle && !input.items) {
        throw new Error("nothing to change");
      }

      // menuUpdate always takes the full title and item list, so start from the current menu
      const previousMenu = await fetchMenu(shopifyClient, id);

      const query = gql`
        #graphql

        mutation menuUpdate($id: ID!, $title: String!, $handle: String, $items: [MenuItemUpdateInput!]!) {
          menuUpdate(id: $id, title: $title, handle: $handle, items: $items) {
            menu {
              id
            }
            userErrors {
              field
              message
              code
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, {
        id,
        title: input.title ?? previousMenu.title,
        ...(input.handle && { handle: input.handle }),
        items: toMenuItemInputs(input.items ?? previousMenu.items, { keepIds: true }),
      })) as {
        menuUpdate: { menu: { id: string } | null; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.menuUpdate.userErrors, "update menu");

      return { menu: await fetchMenu(shopifyClient, id), previousMenu };
    } catch (error) {
      handleToolError("update menu", error);
    }
  },
};

export { updateMenu };
