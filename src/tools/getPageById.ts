import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { normalizeGid } from "../lib/normalize.js";
import { handleToolError } from "../lib/toolUtils.js";

// Input schema for getPageById
const GetPageByIdInputSchema = z.object({
  pageId: z.string().min(1).describe("The page ID (e.g. gid://shopify/Page/123 or just 123)"),
});

type GetPageByIdInput = z.infer<typeof GetPageByIdInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const getPageById = {
  name: "get-page-by-id",
  description: "Get one online store page, including its full HTML body.",
  schema: GetPageByIdInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetPageByIdInput) => {
    try {
      const id = normalizeGid("Page", input.pageId);

      const query = gql`
        #graphql

        query GetPageById($id: ID!) {
          page(id: $id) {
            id
            title
            handle
            body
            isPublished
            publishedAt
            templateSuffix
            createdAt
            updatedAt
          }
        }
      `;

      const data = (await shopifyClient.request(query, { id })) as { page: any };
      if (!data.page) {
        throw new Error(`Page ${id} not found`);
      }

      return { page: data.page };
    } catch (error) {
      handleToolError("fetch page", error);
    }
  },
};

export { getPageById };
