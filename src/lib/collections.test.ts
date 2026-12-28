import { describe, expect, it } from "@jest/globals";
import { buildMembershipUpdate, newSource } from "./collections.js";
import type { CollectionSourceNode } from "./collections.js";

const tagCondition = (id: string, tagRelation = "TAGGED_WITH") => ({
  __typename: "CollectionSourceInclusionConditionProductTag",
  id,
  tagRelation,
});

const source = (overrides: Partial<CollectionSourceNode> = {}): CollectionSourceNode => ({
  __typename: "CollectionConditionsSource",
  id: "source-1",
  title: "Products",
  shareable: false,
  inclusion: { conditions: [] },
  ...overrides,
});

const newTagCondition = {
  productTag: { relation: "TAGGED_WITH", matchType: "ANY", values: ["baby"] },
};

describe("newSource", () => {
  it("returns null without tags or products", () => {
    expect(newSource(undefined, [])).toBeNull();
  });

  it("combines a tag rule with hand-picked products", () => {
    expect(newSource({ tags: ["baby"], match: "ANY" }, ["p1"])).toEqual({
      source: {
        title: "Products",
        inclusion: { matchType: "ALL", conditions: [newTagCondition], selections: [{ productId: "p1" }] },
      },
    });
  });
});

describe("buildMembershipUpdate", () => {
  const tagRule = { tags: ["baby"], match: "ANY" as const };

  it("changes nothing when no membership change is given", () => {
    expect(buildMembershipUpdate([source()], {})).toEqual({});
  });

  it("creates a source when the collection has none", () => {
    expect(buildMembershipUpdate([], { tagRule })).toEqual({
      sourcesToCreate: [
        { source: { title: "Products", inclusion: { matchType: "ALL", conditions: [newTagCondition] } } },
      ],
    });
  });

  it("replaces the current tag rule and leaves other conditions and the match type alone", () => {
    const conditions = [
      tagCondition("tag-1"),
      tagCondition("tag-2", "NOT_TAGGED_WITH"),
      { __typename: "CollectionSourceInclusionConditionProductType", id: "type-1" },
    ];
    expect(buildMembershipUpdate([source({ inclusion: { conditions } })], { tagRule })).toEqual({
      sourcesToUpdate: [
        {
          condition: {
            id: "source-1",
            inclusion: { conditionsToDelete: ["tag-1"], conditionsToCreate: [newTagCondition] },
          },
        },
      ],
    });
  });

  it("removes the tag rule when given no tags", () => {
    const sources = [source({ inclusion: { conditions: [tagCondition("tag-1")] } })];
    expect(buildMembershipUpdate(sources, { tagRule: { tags: [], match: "ANY" } })).toEqual({
      sourcesToUpdate: [{ condition: { id: "source-1", inclusion: { conditionsToDelete: ["tag-1"] } } }],
    });
  });

  it("adds and removes hand-picked products", () => {
    expect(buildMembershipUpdate([source()], { productIdsToAdd: ["p1"], productIdsToRemove: ["p2"] })).toEqual({
      sourcesToUpdate: [
        {
          condition: {
            id: "source-1",
            inclusion: { selectionsToAdd: [{ productId: "p1" }], selectionsToRemove: [{ productId: "p2" }] },
          },
        },
      ],
    });
  });

  it("never changes a source shared with other collections", () => {
    const update = buildMembershipUpdate([source({ shareable: true })], { productIdsToAdd: ["p1"] });
    expect(update).toEqual({
      sourcesToCreate: [{ source: { title: "Products", inclusion: { selections: [{ productId: "p1" }] } } }],
    });
  });

  it("refuses a collection with several sources of its own", () => {
    expect(() => buildMembershipUpdate([source(), source({ id: "source-2" })], { tagRule })).toThrow(
      "2 product sources",
    );
  });
});
