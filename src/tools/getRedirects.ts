import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { edgesToNodes, handleToolError } from "../lib/toolUtils.js";

// Input schema for getRedirects
const GetRedirectsInputSchema = z.object({
  first: z.number().min(1).max(250).default(50).describe("Number of redirects to return (default 50, max 250)"),
  after: z.string().optional().describe("Cursor for pagination"),
  query: z.string().optional().describe("Search query (e.g. 'path:/old-page' or 'target:/pages/new-page')"),
});

type GetRedirectsInput = z.infer<typeof GetRedirectsInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const getRedirects = {
  name: "get-redirects",
  description: "List the online store's URL redirects.",
  schema: GetRedirectsInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetRedirectsInput) => {
    try {
      const query = gql`
        #graphql

        query GetRedirects($first: Int!, $after: String, $query: String) {
          urlRedirects(first: $first, after: $after, query: $query) {
            edges {
              node {
                id
                path
                target
              }
            }
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, { ...input })) as { urlRedirects: any };

      return {
        redirects: edgesToNodes(data.urlRedirects),
        pageInfo: data.urlRedirects.pageInfo,
      };
    } catch (error) {
      handleToolError("fetch redirects", error);
    }
  },
};

export { getRedirects };
