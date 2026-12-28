import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { edgesToNodes, handleToolError } from "../lib/toolUtils.js";

// Input schema for getMenus
const GetMenusInputSchema = z.object({
  first: z.number().min(1).max(50).default(25).describe("Number of menus to return (default 25, max 50)"),
  after: z.string().optional().describe("Cursor for pagination"),
});

type GetMenusInput = z.infer<typeof GetMenusInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const getMenus = {
  name: "get-menus",
  description:
    "List the online store's navigation menus with their items, including nested items. " +
    "The main menu usually has the handle 'main-menu' and the footer menu 'footer'.",
  schema: GetMenusInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetMenusInput) => {
    try {
      const query = gql`
        #graphql

        query GetMenus($first: Int!, $after: String) {
          menus(first: $first, after: $after) {
            edges {
              node {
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
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, { ...input })) as { menus: any };

      return {
        menus: edgesToNodes(data.menus),
        pageInfo: data.menus.pageInfo,
      };
    } catch (error) {
      handleToolError("fetch menus", error);
    }
  },
};

export { getMenus };
