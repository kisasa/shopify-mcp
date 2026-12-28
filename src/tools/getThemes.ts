import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { edgesToNodes, handleToolError } from "../lib/toolUtils.js";

// Input schema for getThemes
const GetThemesInputSchema = z.object({
  first: z.number().min(1).max(50).default(25).describe("Number of themes to return (default 25, max 50)"),
});

type GetThemesInput = z.infer<typeof GetThemesInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const getThemes = {
  name: "get-themes",
  description:
    "List the online store's themes with their ID, name, and role. MAIN is the live theme; UNPUBLISHED themes are drafts.",
  schema: GetThemesInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetThemesInput) => {
    try {
      const query = gql`
        #graphql

        query GetThemes($first: Int!) {
          themes(first: $first) {
            edges {
              node {
                id
                name
                role
                processing
                createdAt
                updatedAt
              }
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, { ...input })) as { themes: any };

      return { themes: edgesToNodes(data.themes) };
    } catch (error) {
      handleToolError("fetch themes", error);
    }
  },
};

export { getThemes };
