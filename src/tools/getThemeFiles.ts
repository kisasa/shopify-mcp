import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { normalizeGid } from "../lib/normalize.js";
import { edgesToNodes, handleToolError } from "../lib/toolUtils.js";

// Input schema for getThemeFiles
const GetThemeFilesInputSchema = z.object({
  themeId: z.string().min(1).describe("The theme ID (e.g. gid://shopify/OnlineStoreTheme/123 or just 123)"),
  filenames: z
    .array(z.string().min(1))
    .min(1)
    .max(50)
    .optional()
    .describe("Files to match, e.g. ['templates/index.json']. '*' matches any characters, as in 'sections/*'."),
  includeContent: z
    .boolean()
    .default(false)
    .describe("If true, also return each file's content. Needs filenames, to keep the response small."),
  first: z.number().min(1).max(500).default(250).describe("Number of files to return (default 250, max 500)"),
  after: z.string().optional().describe("Cursor for pagination"),
});

type GetThemeFilesInput = z.infer<typeof GetThemeFilesInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const getThemeFiles = {
  name: "get-theme-files",
  description:
    "List a theme's files, or read the content of specific ones. Read only: this server can't change, publish, or delete themes.",
  schema: GetThemeFilesInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetThemeFilesInput) => {
    try {
      const { themeId, filenames, includeContent, first, after } = input;
      if (includeContent && !filenames) {
        throw new Error("provide filenames when includeContent is true");
      }

      const query = gql`
        #graphql

        query GetThemeFiles(
          $id: ID!
          $filenames: [String!]
          $first: Int!
          $after: String
          $includeContent: Boolean!
        ) {
          theme(id: $id) {
            id
            name
            role
            files(first: $first, after: $after, filenames: $filenames) {
              edges {
                node {
                  filename
                  size
                  contentType
                  updatedAt
                  body @include(if: $includeContent) {
                    ... on OnlineStoreThemeFileBodyText {
                      content
                    }
                    ... on OnlineStoreThemeFileBodyBase64 {
                      contentBase64
                    }
                    ... on OnlineStoreThemeFileBodyUrl {
                      url
                    }
                  }
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
              userErrors {
                code
                filename
              }
            }
          }
        }
      `;

      const data = (await shopifyClient.request(query, {
        id: normalizeGid("OnlineStoreTheme", themeId),
        filenames,
        first,
        after,
        includeContent,
      })) as { theme: any };

      if (!data.theme) {
        throw new Error(`Theme ${themeId} not found`);
      }

      const { files, ...theme } = data.theme;
      return {
        theme,
        files: edgesToNodes<any>(files).map(({ body, ...file }) => ({ ...file, ...body })),
        pageInfo: files.pageInfo,
        fileErrors: files.userErrors,
      };
    } catch (error) {
      handleToolError("fetch theme files", error);
    }
  },
};

export { getThemeFiles };
