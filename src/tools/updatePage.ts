import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { normalizeGid } from "../lib/normalize.js";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for updatePage
const UpdatePageInputSchema = z.object({
  pageId: z.string().min(1).describe("The page ID (e.g. gid://shopify/Page/123 or just 123)"),
  title: z.string().min(1).optional(),
  handle: z.string().optional().describe("URL slug, e.g. 'about-us' for /pages/about-us"),
  body: z
    .string()
    .optional()
    .describe("Page content as HTML. Replaces the whole body, so read the current one with get-page-by-id first."),
  isPublished: z.boolean().optional().describe("Whether shoppers can see the page"),
  templateSuffix: z
    .string()
    .optional()
    .describe(
      "Theme template, without the prefix or extension: 'occasions' uses templates/page.occasions.json. " +
        "An empty string resets to the default template.",
    ),
  redirectNewHandle: z
    .boolean()
    .optional()
    .describe("If true, the old handle redirects to the new one. Use when changing the handle of a visible page."),
});

type UpdatePageInput = z.infer<typeof UpdatePageInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const updatePage = {
  name: "update-page",
  description: "Update an online store page. Only the fields you pass change.",
  schema: UpdatePageInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: UpdatePageInput) => {
    try {
      const { pageId, ...page } = input;
      const id = normalizeGid("Page", pageId);
      if (Object.keys(page).length === 0) {
        throw new Error("nothing to change");
      }

      const query = gql`
        #graphql

        mutation pageUpdate($id: ID!, $page: PageUpdateInput!) {
          pageUpdate(id: $id, page: $page) {
            page {
              id
              title
              handle
              isPublished
              publishedAt
              templateSuffix
              updatedAt
            }
            userErrors {
              field
              message
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, { id, page })) as {
        pageUpdate: { page: any; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.pageUpdate.userErrors, "update page");

      return { page: data.pageUpdate.page };
    } catch (error) {
      handleToolError("update page", error);
    }
  },
};

export { updatePage };
