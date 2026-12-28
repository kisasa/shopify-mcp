import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { checkUserErrors } from "./toolUtils.js";
import type { ShopifyUserError } from "./toolUtils.js";

// ── Store files ───────────────────────────────────────────────────────
//
// Files in Shopify's Files area (Content > Files), which themes can use.

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

/**
 * Identify an image by its leading bytes. Uploaded files get a public URL, so
 * local files are checked by content rather than by extension: a private file
 * can't be published by accident because of a wrong path or name.
 */
export function detectImageType(bytes: Uint8Array): string | null {
  const startsWith = (signature: number[], offset = 0) =>
    bytes.length >= offset + signature.length && signature.every((b, i) => bytes[offset + i] === b);
  const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(ascii("GIF8"))) return "image/gif";
  if (startsWith(ascii("RIFF")) && startsWith(ascii("WEBP"), 8)) return "image/webp";
  if (startsWith(ascii("ftypheic"), 4)) return "image/heic";
  return null;
}

/** Read and check a local image. */
async function readLocalImage(filePath: string) {
  if (!path.isAbsolute(filePath)) {
    throw new Error(`filePath must be an absolute path, got "${filePath}"`);
  }
  const { size } = await stat(filePath);
  if (size > MAX_IMAGE_BYTES) {
    throw new Error(`${path.basename(filePath)} is larger than 20 MB`);
  }
  const bytes = await readFile(filePath);
  const mimeType = detectImageType(bytes);
  if (!mimeType) {
    throw new Error(`${path.basename(filePath)} is not a JPEG, PNG, GIF, WebP, or HEIC image`);
  }
  return { bytes, mimeType };
}

/**
 * Send a local image to Shopify's temporary storage and return the URL that
 * fileCreate takes as originalSource.
 */
export async function stageLocalImage(
  client: GraphQLClient,
  filePath: string,
  filename: string = path.basename(filePath),
): Promise<string> {
  const { bytes, mimeType } = await readLocalImage(filePath);

  const mutation = gql`
    #graphql

    mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets {
          url
          resourceUrl
          parameters {
            name
            value
          }
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const data = (await client.request(mutation, {
    input: [{ filename, mimeType, resource: "IMAGE", httpMethod: "POST" }],
  })) as {
    stagedUploadsCreate: {
      stagedTargets: Array<{
        url: string;
        resourceUrl: string;
        parameters: Array<{ name: string; value: string }>;
      }> | null;
      userErrors: ShopifyUserError[];
    };
  };
  checkUserErrors(data.stagedUploadsCreate.userErrors, `prepare the upload of ${filename}`);

  const target = data.stagedUploadsCreate.stagedTargets?.[0];
  if (!target) {
    throw new Error(`Shopify returned no upload target for ${filename}`);
  }

  // The signed form fields must come before the file
  const form = new FormData();
  for (const { name, value } of target.parameters) form.append(name, value);
  form.append("file", new Blob([bytes], { type: mimeType }), filename);

  const response = await fetch(target.url, { method: "POST", body: form });
  if (!response.ok) {
    throw new Error(`Uploading ${filename} failed (HTTP ${response.status})`);
  }
  return target.resourceUrl;
}

/**
 * Flatten a File node. themeReference is how theme settings and JSON templates
 * point to an image; it uses the stored filename, so it is only known once
 * Shopify has processed the image.
 */
export function formatFile(file: any) {
  const url: string | null = file.image?.url ?? file.url ?? null;
  const filename = url ? decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "") : null;
  return {
    id: file.id,
    type: file.__typename,
    status: file.fileStatus,
    alt: file.alt,
    url,
    themeReference: file.__typename === "MediaImage" && filename ? `shopify://shop_images/${filename}` : null,
    width: file.image?.width ?? null,
    height: file.image?.height ?? null,
    errors: file.fileErrors,
  };
}
