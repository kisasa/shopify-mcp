import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import {
  metafieldOwnerTypeSchema,
  normalizeOwnerType,
  OWNER_TYPE_NAMING_NOTE,
} from "../lib/metafieldOwnerType.js";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for updateMetafieldDefinition
const UpdateMetafieldDefinitionInputSchema = z.object({
  ownerType: metafieldOwnerTypeSchema.describe(
    `The resource type the field belongs to. Identifies the definition and can't be changed. ${OWNER_TYPE_NAMING_NOTE}`,
  ),
  namespace: z
    .string()
    .default("custom")
    .describe("Namespace of the definition (default 'custom'). Identifies the definition and can't be changed."),
  key: z.string().min(1).describe("Key of the definition. Identifies the definition and can't be changed."),
  name: z.string().min(1).optional().describe("New name shown in the Shopify admin"),
  description: z.string().optional().describe("New help text shown under the field in the Shopify admin"),
  storefrontAccess: z
    .enum(["NONE", "PUBLIC_READ"])
    .optional()
    .describe("PUBLIC_READ lets the storefront read the field's values, which makes them public"),
  pin: z.boolean().optional().describe("Whether the field shows on the resource's page in the Shopify admin"),
  validations: z
    .array(z.object({ name: z.string(), value: z.string() }))
    .optional()
    .describe("Validation options to set, e.g. [{ name: 'max', value: '40' }]"),
});

type UpdateMetafieldDefinitionInput = z.infer<typeof UpdateMetafieldDefinitionInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const updateMetafieldDefinition = {
  name: "update-metafield-definition",
  description:
    "Update a metafield definition's name, description, storefront access, pinning, or validations. " +
    "The definition is found by ownerType, namespace, and key (see get-metafield-definitions).",
  schema: UpdateMetafieldDefinitionInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: UpdateMetafieldDefinitionInput) => {
    try {
      const { ownerType, namespace, key, storefrontAccess, ...fields } = input;
      if (!storefrontAccess && Object.keys(fields).length === 0) {
        throw new Error("nothing to change");
      }

      const query = gql`
        #graphql

        mutation metafieldDefinitionUpdate($definition: MetafieldDefinitionUpdateInput!) {
          metafieldDefinitionUpdate(definition: $definition) {
            updatedDefinition {
              id
              name
              namespace
              key
              description
              ownerType
              pinnedPosition
              type {
                name
              }
              access {
                storefront
              }
              validations {
                name
                value
              }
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
        definition: {
          ...fields,
          ownerType: normalizeOwnerType(ownerType),
          namespace,
          key,
          ...(storefrontAccess && { access: { storefront: storefrontAccess } }),
        },
      })) as {
        metafieldDefinitionUpdate: { updatedDefinition: any; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.metafieldDefinitionUpdate.userErrors, "update metafield definition");

      return { definition: data.metafieldDefinitionUpdate.updatedDefinition };
    } catch (error) {
      handleToolError("update metafield definition", error);
    }
  },
};

export { updateMetafieldDefinition };
