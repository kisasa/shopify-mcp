import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { GraphQLClient } from "graphql-request";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { detectImageType, formatFile, stageLocalImage } from "./files.js";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01]);

describe("detectImageType", () => {
  it.each([
    ["image/png", PNG],
    ["image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0])],
    ["image/gif", Buffer.from("GIF89a")],
    ["image/webp", Buffer.from("RIFF0000WEBPVP8 ")],
    [null, Buffer.from("SHOPIFY_CLIENT_SECRET=x")],
    [null, Buffer.from("")],
  ])("detects %p", (expected, bytes) => {
    expect(detectImageType(bytes)).toBe(expected);
  });
});

describe("stageLocalImage", () => {
  let dir: string;
  const originalFetch = globalThis.fetch;
  const request = jest.fn<(query: unknown, variables: unknown) => Promise<unknown>>();
  const client = { request } as unknown as GraphQLClient;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "files-test-"));
    request.mockReset().mockResolvedValue({
      stagedUploadsCreate: {
        stagedTargets: [
          {
            url: "https://uploads.example.com/",
            resourceUrl: "https://uploads.example.com/tmp/hero.png",
            parameters: [{ name: "key", value: "tmp/hero.png" }],
          },
        ],
        userErrors: [],
      },
    });
  });

  afterEach(async () => {
    globalThis.fetch = originalFetch;
    await rm(dir, { recursive: true });
  });

  it("uploads the signed fields before the file and returns the resource URL", async () => {
    const file = path.join(dir, "hero.png");
    await writeFile(file, PNG);
    let fields: string[] = [];
    globalThis.fetch = (async (_url: unknown, init: { body: FormData }) => {
      fields = [...init.body.keys()];
      return new Response(null, { status: 201 });
    }) as unknown as typeof fetch;

    await expect(stageLocalImage(client, file)).resolves.toBe("https://uploads.example.com/tmp/hero.png");
    expect(fields).toEqual(["key", "file"]);
    expect(request.mock.calls[0][1]).toEqual({
      input: [{ filename: "hero.png", mimeType: "image/png", resource: "IMAGE", httpMethod: "POST" }],
    });
  });

  it("refuses a file that isn't an image, whatever its name, before contacting Shopify", async () => {
    const file = path.join(dir, "secrets.png");
    await writeFile(file, "SHOPIFY_CLIENT_SECRET=x");
    await expect(stageLocalImage(client, file)).rejects.toThrow("is not a JPEG");
    expect(request).not.toHaveBeenCalled();
  });

  it("refuses a relative path", async () => {
    await expect(stageLocalImage(client, "hero.png")).rejects.toThrow("absolute path");
  });
});

describe("formatFile", () => {
  it("builds the theme reference from the stored filename", () => {
    const file = {
      __typename: "MediaImage",
      id: "gid://shopify/MediaImage/1",
      fileStatus: "READY",
      alt: null,
      fileErrors: [],
      image: { url: "https://cdn.shopify.com/s/files/1/2/files/hero_ab12.jpg?v=1", width: 10, height: 5 },
    };
    expect(formatFile(file).themeReference).toBe("shopify://shop_images/hero_ab12.jpg");
    expect(formatFile({ ...file, fileStatus: "UPLOADED", image: null })).toMatchObject({
      url: null,
      themeReference: null,
    });
  });
});
