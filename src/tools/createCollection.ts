import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { collectionFieldsShape, matchTagsSchema, newSource } from "../lib/collections.js";
import { normalizeGid } from "../lib/normalize.js";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for createCollection
const CreateCollectionInputSchema = z.object({
  title: z.string().min(1),
  ...collectionFieldsShape,
  tags: z
    .array(z.string().min(1))
    .min(1)
    .optional()
    .describe("Automatically include products with these tags"),
  matchTags: matchTagsSchema
    .default("ANY")
    .describe("Whether a product needs ANY of the tags or ALL of them"),
  productIds: z
    .array(z.string().min(1))
    .max(250)
    .optional()
    .describe("Products to include by hand (GIDs or bare numeric IDs). Can be combined with tags."),
});

type CreateCollectionInput = z.infer<typeof CreateCollectionInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const createCollection = {
  name: "create-collection",
  description:
    "Create a collection, filled by product tags, hand-picked products, or both. " +
    "The new collection is not visible on any sales channel until you call publish-collection. " +
    "Needs API version 2026-07 or later.",
  schema: CreateCollectionInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: CreateCollectionInput) => {
    try {
      const { tags, matchTags, productIds = [], ...fields } = input;
      const source = newSource(
        tags && { tags, match: matchTags },
        productIds.map((id) => normalizeGid("Product", id)),
      );

      const query = gql`
        #graphql

        mutation collectionCreate($collection: CollectionCreateInput!) {
          collectionCreate(collection: $collection) {
            collection {
              id
              title
              handle
              descriptionHtml
              sortOrder
              templateSuffix
              image {
                url
                altText
              }
              seo {
                title
                description
              }
            }
            userErrors {
              field
              message
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, {
        collection: { ...fields, ...(source && { sources: [source] }) },
      })) as {
        collectionCreate: { collection: any; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.collectionCreate.userErrors, "create collection");

      return { collection: data.collectionCreate.collection };
    } catch (error) {
      handleToolError("create collection", error);
    }
  },
};

export { createCollection };
