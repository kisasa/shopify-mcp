import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { edgesToNodes, handleToolError } from "../lib/toolUtils.js";

// Input schema for getPages
const GetPagesInputSchema = z.object({
  first: z.number().min(1).max(250).default(50).describe("Number of pages to return (default 50, max 250)"),
  after: z.string().optional().describe("Cursor for pagination"),
  query: z
    .string()
    .optional()
    .describe("Search query (e.g. 'title:About', 'handle:contact', or 'published_status:published')"),
});

type GetPagesInput = z.infer<typeof GetPagesInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const getPages = {
  name: "get-pages",
  description:
    "List online store pages with their handle, template, and whether they are visible. Use get-page-by-id for a page's full content.",
  schema: GetPagesInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetPagesInput) => {
    try {
      const query = gql`
        #graphql

        query GetPages($first: Int!, $after: String, $query: String) {
          pages(first: $first, after: $after, query: $query, sortKey: TITLE) {
            edges {
              node {
                id
                title
                handle
                isPublished
                publishedAt
                templateSuffix
                bodySummary
                updatedAt
              }
            }
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, { ...input })) as { pages: any };

      return {
        pages: edgesToNodes(data.pages),
        pageInfo: data.pages.pageInfo,
      };
    } catch (error) {
      handleToolError("fetch pages", error);
    }
  },
};

export { getPages };
