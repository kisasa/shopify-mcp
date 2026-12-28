import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";
import { formatFile, stageLocalImage } from "../lib/files.js";
import { checkUserErrors, handleToolError } from "../lib/toolUtils.js";
import type { ShopifyUserError } from "../lib/toolUtils.js";

// Input schema for uploadFiles
const UploadFilesInputSchema = z.object({
  files: z
    .array(
      z.object({
        url: z.string().url().optional().describe("Public URL Shopify can download the image from. Provide this OR filePath."),
        filePath: z
          .string()
          .optional()
          .describe(
            "Absolute path of an image on the computer running this server (JPEG, PNG, GIF, WebP, or HEIC, up to 20 MB). " +
              "Provide this OR url.",
          ),
        filename: z.string().optional().describe("Name to store the file under, with extension. Defaults to the source's name."),
        alt: z.string().optional().describe("Alt text for screen readers"),
      }),
    )
    .min(1)
    .max(20)
    .describe("Images to upload (max 20 per call)"),
});

type UploadFilesInput = z.infer<typeof UploadFilesInputSchema>;

// Will be initialized in index.ts
let shopifyClient: GraphQLClient;

const uploadFiles = {
  name: "upload-files",
  description:
    "Upload images to the store's Files area, for use in themes, pages, and collections. Uploaded files get a public URL. " +
    "Shopify processes them after the upload, so use get-files with the returned IDs to get each url and themeReference. " +
    "For product images, use add-product-media instead.",
  schema: UploadFilesInputSchema,

  initialize(client: GraphQLClient) {
    shopifyClient = client;
  },

  execute: async (input: UploadFilesInput) => {
    try {
      for (const file of input.files) {
        if (!!file.url === !!file.filePath) {
          throw new Error("provide exactly one of url or filePath for each file");
        }
      }

      const sources = await Promise.all(
        input.files.map((file) => file.url ?? stageLocalImage(shopifyClient, file.filePath!, file.filename)),
      );

      const query = gql`
        #graphql

        mutation fileCreate($files: [FileCreateInput!]!) {
          fileCreate(files: $files) {
            files {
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
        files: input.files.map(({ filename, alt }, i) => ({
          originalSource: sources[i],
          contentType: "IMAGE",
          ...(filename && { filename }),
          ...(alt && { alt }),
        })),
      })) as {
        fileCreate: { files: any[] | null; userErrors: ShopifyUserError[] };
      };

      checkUserErrors(data.fileCreate.userErrors, "upload files");

      return { files: (data.fileCreate.files ?? []).map(formatFile) };
    } catch (error) {
      handleToolError("upload files", error);
    }
  },
};

export { uploadFiles };
