import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import {
  buildMembershipUpdate,
  collectionFieldsShape,
  fetchCollectionSources,
  matchTagsSchema,
} from "../lib/collections.js";
import { normalizeGid } from "../lib/normalize.js";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for updateCollection
const UpdateCollectionInputSchema = z.object({
  collectionId: z.string().min(1).describe("The collection ID (e.g. gid://shopify/Collection/123 or just 123)"),
  title: z.string().min(1).optional(),
  ...collectionFieldsShape,
  redirectNewHandle: z
    .boolean()
    .optional()
    .describe("If true, the old handle redirects to the new one. Use when changing the handle of a published collection."),
  tags: z
    .array(z.string().min(1))
    .optional()
    .describe(
      "Replaces the tags that automatically include products. An empty array removes the tag rule. " +
        "Other conditions, such as product type, are kept.",
    ),
  matchTags: matchTagsSchema
    .default("ANY")
    .describe("Whether a product needs ANY of the tags or ALL of them. Only used with tags."),
  productIdsToAdd: z
    .array(z.string().min(1))
    .max(250)
    .optional()
    .describe("Products to include by hand (GIDs or bare numeric IDs)"),
  productIdsToRemove: z
    .array(z.string().min(1))
    .max(250)
    .optional()
    .describe("Hand-picked products to remove. Products that match the tag rule stay."),
});

type UpdateCollectionInput = z.infer<typeof UpdateCollectionInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const updateCollection = {
  name: "update-collection",
  description:
    "Update a collection's details or which products it includes. Only the fields you pass change. " +
    "Shopify may take a moment to apply product changes. Needs API version 2026-07 or later.",
  schema: UpdateCollectionInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: UpdateCollectionInput) => {
    try {
      const { collectionId, tags, matchTags, productIdsToAdd = [], productIdsToRemove = [], ...fields } = input;
      const id = normalizeGid("Collection", collectionId);
      const toProductGid = (productId: string) => normalizeGid("Product", productId);

      const changesMembership = !!tags || productIdsToAdd.length > 0 || productIdsToRemove.length > 0;
      const membership = changesMembership
        ? buildMembershipUpdate(await fetchCollectionSources(shopifyClient, id), {
            tagRule: tags && { tags, match: matchTags },
            productIdsToAdd: productIdsToAdd.map(toProductGid),
            productIdsToRemove: productIdsToRemove.map(toProductGid),
          })
        : {};

      const collection = { ...fields, ...membership };
      if (Object.keys(collection).length === 0) {
        throw new Error("nothing to change");
      }

      const query = gql`
        #graphql

        mutation collectionUpdate($collection: CollectionUpdateInput!) {
          collectionUpdate(collection: $collection) {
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
            job {
              id
              done
            }
            userErrors {
              field
              message
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, { collection: { id, ...collection } })) as {
        collectionUpdate: { collection: any; job: any; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.collectionUpdate.userErrors, "update collection");

      return {
        collection: data.collectionUpdate.collection,
        job: data.collectionUpdate.job,
      };
    } catch (error) {
      handleToolError("update collection", error);
    }
  },
};

export { updateCollection };
