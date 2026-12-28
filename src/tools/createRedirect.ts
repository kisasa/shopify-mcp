import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for createRedirect
const CreateRedirectInputSchema = z.object({
  path: z
    .string()
    .regex(/^\/[^/]/, "Path must start with a single / and leave out the domain")
    .describe("The old address, without the domain, e.g. '/earrings'"),
  target: z
    .string()
    .min(1)
    .describe("Where to send visitors: a path such as '/pages/earrings', or a full URL"),
});

type CreateRedirectInput = z.infer<typeof CreateRedirectInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const createRedirect = {
  name: "create-redirect",
  description:
    "Create an online store URL redirect. It takes effect right away, but only for addresses that no longer show a page.",
  schema: CreateRedirectInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: CreateRedirectInput) => {
    try {
      const query = gql`
        #graphql

        mutation urlRedirectCreate($urlRedirect: UrlRedirectInput!) {
          urlRedirectCreate(urlRedirect: $urlRedirect) {
            urlRedirect {
              id
              path
              target
            }
            userErrors {
              field
              message
              code
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, { urlRedirect: input })) as {
        urlRedirectCreate: { urlRedirect: any; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.urlRedirectCreate.userErrors, "create redirect");

      return { redirect: data.urlRedirectCreate.urlRedirect };
    } catch (error) {
      handleToolError("create redirect", error);
    }
  },
};

export { createRedirect };
