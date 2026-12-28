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

// Input schema for createMetafieldDefinition
const CreateMetafieldDefinitionInputSchema = z.object({
  ownerType: metafieldOwnerTypeSchema.describe(
    `The resource type the field belongs to (e.g. PRODUCT, COLLECTION, PAGE). ${OWNER_TYPE_NAMING_NOTE}`,
  ),
  name: z.string().min(1).describe("Name shown in the Shopify admin, e.g. 'Care instructions'"),
  namespace: z
    .string()
    .min(3)
    .max(255)
    .default("custom")
    .describe("Metafield namespace (default 'custom', the one the Shopify admin uses)"),
  key: z
    .string()
    .regex(/^[A-Za-z0-9_-]{2,64}$/, "Key must be 2-64 letters, numbers, hyphens, or underscores")
    .describe("Identifier within the namespace, e.g. 'care_instructions'"),
  type: z
    .string()
    .min(1)
    .describe(
      "Metafield type, e.g. 'single_line_text_field', 'multi_line_text_field', 'rich_text_field', 'boolean', " +
        "'number_integer', 'file_reference', 'product_reference'. Prefix with 'list.' for a list. Can't be changed later.",
    ),
  description: z.string().optional().describe("Help text shown under the field in the Shopify admin"),
  storefrontAccess: z
    .enum(["NONE", "PUBLIC_READ"])
    .optional()
    .describe(
      "PUBLIC_READ lets the storefront read the field's values, which makes them public. " +
        "Use NONE for private information. If omitted, Shopify's default applies.",
    ),
  pin: z.boolean().optional().describe("If true, the field shows on the resource's page in the Shopify admin"),
  validations: z
    .array(z.object({ name: z.string(), value: z.string() }))
    .optional()
    .describe("Validation options, e.g. [{ name: 'choices', value: '[\"In stock\",\"Made to order\"]' }]"),
});

type CreateMetafieldDefinitionInput = z.infer<typeof CreateMetafieldDefinitionInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const createMetafieldDefinition = {
  name: "create-metafield-definition",
  description:
    "Create a metafield definition: a custom field on products, collections, pages, and other resources. " +
    "Set its values with set-metafields.",
  schema: CreateMetafieldDefinitionInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: CreateMetafieldDefinitionInput) => {
    try {
      const { ownerType, storefrontAccess, ...fields } = input;

      const query = gql`
        #graphql

        mutation metafieldDefinitionCreate($definition: MetafieldDefinitionInput!) {
          metafieldDefinitionCreate(definition: $definition) {
            createdDefinition {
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
          ...(storefrontAccess && { access: { storefront: storefrontAccess } }),
        },
      })) as {
        metafieldDefinitionCreate: { createdDefinition: any; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.metafieldDefinitionCreate.userErrors, "create metafield definition");

      return { definition: data.metafieldDefinitionCreate.createdDefinition };
    } catch (error) {
      handleToolError("create metafield definition", error);
    }
  },
};

export { createMetafieldDefinition };
