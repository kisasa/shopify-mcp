import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { fetchMenu, menuItemSchema, toMenuItemInputs } from "../lib/menus.js";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for createMenu
const CreateMenuInputSchema = z.object({
  title: z.string().min(1).describe("Name shown in the Shopify admin"),
  handle: z.string().min(1).describe("Identifier the theme uses to pick the menu, e.g. 'footer-shop'"),
  items: z.array(menuItemSchema).describe("Menu items in order, nested up to three levels"),
});

type CreateMenuInput = z.infer<typeof CreateMenuInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const createMenu = {
  name: "create-menu",
  description:
    "Create an online store navigation menu. It doesn't show on the site until a theme section uses it, " +
    "so this is a safe way to prepare a new menu next to the current one.",
  schema: CreateMenuInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: CreateMenuInput) => {
    try {
      const query = gql`
        #graphql

        mutation menuCreate($title: String!, $handle: String!, $items: [MenuItemCreateInput!]!) {
          menuCreate(title: $title, handle: $handle, items: $items) {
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
        title: input.title,
        handle: input.handle,
        items: toMenuItemInputs(input.items, { keepIds: false }),
      })) as {
        menuCreate: { menu: { id: string }; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.menuCreate.userErrors, "create menu");

      return { menu: await fetchMenu(shopifyClient, data.menuCreate.menu.id) };
    } catch (error) {
      handleToolError("create menu", error);
    }
  },
};

export { createMenu };
