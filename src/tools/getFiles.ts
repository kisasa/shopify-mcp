import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { formatFile } from "../lib/files.js";
import { edgesToNodes, handleToolError } from "../lib/toolUtils.js";

// Input schema for getFiles
const GetFilesInputSchema = z.object({
  ids: z
    .array(z.string().min(1))
    .min(1)
    .max(50)
    .optional()
    .describe("File GIDs to fetch, e.g. those returned by upload-files. When provided, the other inputs are ignored."),
  query: z.string().optional().describe("Search query (e.g. 'filename:hero' or 'media_type:IMAGE')"),
  first: z.number().min(1).max(100).default(25).describe("Number of files to return (default 25, max 100)"),
  after: z.string().optional().describe("Cursor for pagination"),
});

type GetFilesInput = z.infer<typeof GetFilesInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const getFiles = {
  name: "get-files",
  description:
    "List files in the store's Files area, newest first, or fetch specific ones by ID. Returns each file's status, public url, " +
    "and themeReference (the shopify:// address that theme image settings use). The url is null until status is READY.",
  schema: GetFilesInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: GetFilesInput) => {
    try {
      const { ids, query: searchQuery, first, after } = input;

      if (ids) {
        const query = gql`
          #graphql

          query GetFilesByIds($ids: [ID!]!) {
            nodes(ids: $ids) {
              __typename
              ... on File {
                id
                alt
                fileStatus
                fileErrors {
                  code
                  message
                }
              }
              ... on MediaImage {
                image {
                  url
                  width
                  height
                }
              }
              ... on GenericFile {
                url
              }
            }
          }
        `;
        const data = (await shopifyClient.request(query, { ids })) as { nodes: any[] };
        return {
          files: data.nodes.filter((node) => node?.id).map(formatFile),
          notFound: ids.filter((_, i) => !data.nodes[i]?.id),
        };
      }

      const query = gql`
        #graphql

        query GetFiles($first: Int!, $after: String, $query: String) {
          files(first: $first, after: $after, query: $query, sortKey: CREATED_AT, reverse: true) {
            edges {
              node {
                __typename
                id
                alt
                fileStatus
                fileErrors {
                  code
                  message
                }
                ... on MediaImage {
                  image {
                    url
                    width
                    height
                  }
                }
                ... on GenericFile {
                  url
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
      const data = (await shopifyClient.request(query, { first, after, query: searchQuery })) as { files: any };

      return {
        files: edgesToNodes<any>(data.files).map(formatFile),
        pageInfo: data.files.pageInfo,
      };
    } catch (error) {
      handleToolError("fetch files", error);
    }
  },
};

export { getFiles };
