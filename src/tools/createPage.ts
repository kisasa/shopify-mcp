import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for createPage
const CreatePageInputSchema = z.object({
  title: z.string().min(1),
  handle: z
    .string()
    .optional()
    .describe("URL slug, e.g. 'about-us' for /pages/about-us. Auto-generated from title if omitted."),
  body: z.string().optional().describe("Page content as HTML"),
  isPublished: z
    .boolean()
    .default(false)
    .describe("Whether shoppers can see the page. Defaults to false, so new pages start hidden."),
  templateSuffix: z
    .string()
    .optional()
    .describe("Theme template, without the prefix or extension: 'occasions' uses templates/page.occasions.json"),
});

type CreatePageInput = z.infer<typeof CreatePageInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const createPage = {
  name: "create-page",
  description: "Create an online store page. The page stays hidden from shoppers unless isPublished is true.",
  schema: CreatePageInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: CreatePageInput) => {
    try {
      const query = gql`
        #graphql

        mutation pageCreate($page: PageCreateInput!) {
          pageCreate(page: $page) {
            page {
              id
              title
              handle
              isPublished
              publishedAt
              templateSuffix
            }
            userErrors {
              field
              message
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, { page: input })) as {
        pageCreate: { page: any; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.pageCreate.userErrors, "create page");

      return { page: data.pageCreate.page };
    } catch (error) {
      handleToolError("create page", error);
    }
  },
};

export { createPage };
