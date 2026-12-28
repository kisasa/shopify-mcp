import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import {
  metafieldOwnerTypeSchema,
  normalizeOwnerType,
  OWNER_TYPE_NAMING_NOTE,
} from "../lib/metafieldOwnerType.js";
import { edgesToNodes, handleToolError } from "../lib/toolUtils.js";

const GetMetafieldDefinitionsInputSchema = z.object({
  ownerType: metafieldOwnerTypeSchema.describe(
    `The resource type to get metafield definitions for (e.g. PRODUCT, ORDER, CUSTOMER). ${OWNER_TYPE_NAMING_NOTE}`,
  ),
  first: z
    .number()
    .min(1)
    .max(100)
    .default(50)
    .optional()
    .describe("Number of definitions to return (default 50, max 100)"),
});
type GetMetafieldDefinitionsInput = z.infer<
  typeof GetMetafieldDefinitionsInputSchema
>;

let shopifyClient: GraphQLClient;

const getMetafieldDefinitions = {
  name: "get-metafield-definitions",
  description:
    "Discover custom metafield definitions for any resource type (PRODUCT, ORDER, CUSTOMER, etc.). Returns namespace, key, name, type, storefront access, and validations.",
  schema: GetMetafieldDefinitionsInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetMetafieldDefinitionsInput) => {
    try {
      const query = gql`
        #graphql

        query GetMetafieldDefinitions(
          $ownerType: MetafieldOwnerType!
          $first: Int!
        ) {
          metafieldDefinitions(ownerType: $ownerType, first: $first) {
            edges {
              node {
                id
                namespace
                key
                name
                description
                ownerType
                pinnedPosition
                access {
                  storefront
                }
                type {
                  name
                  category
                }
                validations {
                  name
                  type
                  value
                }
              }
            }
          }
        }
      `;

      const variables = {
        ownerType: normalizeOwnerType(input.ownerType),
        first: input.first ?? 50,
      };

      const data: any = await shopifyClient.request(query, variables);
      const definitions = edgesToNodes(data.metafieldDefinitions);

      return {
        ownerType: input.ownerType,
        definitionsCount: definitions.length,
        definitions,
      };
    } catch (error) {
      handleToolError("fetch metafield definitions", error);
    }
  },
};

export { getMetafieldDefinitions };
