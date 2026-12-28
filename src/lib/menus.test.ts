import { describe, expect, it } from "@jest/globals";
import { toMenuItemInputs } from "./menus.js";

describe("toMenuItemInputs", () => {
  const items = [
    {
      id: "gid://shopify/MenuItem/1",
      title: "Occasions",
      type: "PAGE",
      resourceId: "gid://shopify/Page/1",
      url: "/pages/occasions",
      tags: [],
      items: [{ id: "gid://shopify/MenuItem/2", title: "Blog", type: "HTTP", url: "https://example.com", items: [] }],
    },
  ];

  it("turns items read from Shopify into update inputs, keeping IDs and nesting", () => {
    expect(toMenuItemInputs(items, { keepIds: true })).toEqual([
      {
        id: "gid://shopify/MenuItem/1",
        title: "Occasions",
        type: "PAGE",
        resourceId: "gid://shopify/Page/1",
        items: [{ id: "gid://shopify/MenuItem/2", title: "Blog", type: "HTTP", url: "https://example.com" }],
      },
    ]);
  });

  it("drops IDs at every level for a new menu", () => {
    expect(JSON.stringify(toMenuItemInputs(items, { keepIds: false }))).not.toContain("MenuItem");
  });

  it("rejects items that are missing what they link to", () => {
    expect(() => toMenuItemInputs([{ title: "Baby", type: "COLLECTION" }], { keepIds: false })).toThrow(
      'Menu item "Baby" has type COLLECTION, so it needs a resourceId',
    );
    expect(() => toMenuItemInputs([{ title: "Blog", type: "HTTP" }], { keepIds: false })).toThrow("needs a url");
  });
});
