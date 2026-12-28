import type { GraphQLClient } from "graphql-request";
import { handleToolError } from "../lib/toolUtils.js";
import {
  PublishCollectionInputSchema,
  changeCollectionPublications,
} from "../lib/publications.js";
import type { PublishCollectionInput } from "../lib/publications.js";

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const publishCollection = {
  name: "publish-collection",
  description: "Publish a collection to one or more sales channels, by publicationIds or exact publicationNames (see get-publications). New collections start unpublished. Returns the collection's state on every channel afterwards, plus userErrors.",
  schema: PublishCollectionInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: PublishCollectionInput) => {
    try {
      return await changeCollectionPublications(shopifyClient, "publish", input);
    } catch (error) {
      handleToolError("publish collection", error);
    }
  },
};

export { publishCollection };
