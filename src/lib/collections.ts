import type { GraphQLClient } from "graphql-request";
import { gql } from "graphql-request";
import { z } from "zod";

// ── Collection inputs and membership ──────────────────────────────────
//
// Since Admin API 2026-07 a collection's products come from `sources`, which
// replace the deprecated `ruleSet`. These helpers translate the two kinds of
// membership the tools support, tags and hand-picked products, to and from a
// collection's sources.

export const COLLECTION_SORT_ORDERS = [
  "ALPHA_ASC",
  "ALPHA_DESC",
  "BEST_SELLING",
  "CREATED",
  "CREATED_DESC",
  "MANUAL",
  "MOST_RELEVANT",
  "PRICE_ASC",
  "PRICE_DESC",
] as const;

/** Collection fields that create-collection and update-collection both accept. */
export const collectionFieldsShape = {
  handle: z.string().optional().describe("URL slug, e.g. 'baby-gifts' for /collections/baby-gifts"),
  descriptionHtml: z.string().optional().describe("Description shown on the collection page, as HTML"),
  image: z
    .object({
      src: z.string().min(1).describe("Public URL of the image, such as the url returned by get-files"),
      altText: z.string().optional().describe("Alt text for screen readers"),
    })
    .optional()
    .describe("Collection image"),
  sortOrder: z.enum(COLLECTION_SORT_ORDERS).optional().describe("How products are ordered on the collection page"),
  templateSuffix: z
    .string()
    .optional()
    .describe(
      "Theme template for the collection page, without the prefix or extension: 'occasion' uses templates/collection.occasion.json",
    ),
  seo: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
    })
    .optional()
    .describe("SEO title and description for search engines"),
};

export const matchTagsSchema = z.enum(["ANY", "ALL"]);

export interface TagRule {
  tags: string[];
  match: "ANY" | "ALL";
}

/** A tag rule as the productTag condition a source expects. */
export function tagCondition(rule: TagRule) {
  return {
    productTag: { relation: "TAGGED_WITH", matchType: rule.match, values: rule.tags },
  };
}

function productSelections(productIds: string[]) {
  return productIds.map((productId) => ({ productId }));
}

/** A new source holding the tag rule and/or hand-picked products, or null when there is neither. */
export function newSource(rule: TagRule | undefined, productIds: string[]) {
  if (!rule && productIds.length === 0) return null;
  return {
    source: {
      title: "Products",
      inclusion: {
        ...(rule && { matchType: "ALL", conditions: [tagCondition(rule)] }),
        ...(productIds.length > 0 && { selections: productSelections(productIds) }),
      },
    },
  };
}

interface SourceCondition {
  __typename: string;
  id: string;
  tagRelation?: string;
}

/** A collection source as returned by fetchCollectionSources. */
export interface CollectionSourceNode {
  __typename: string;
  id: string;
  title: string;
  shareable?: boolean;
  inclusion?: { conditions: SourceCondition[] };
}

export interface MembershipChange {
  /** The new tag rule. An empty tags list removes the current rule. */
  tagRule?: TagRule;
  productIdsToAdd?: string[];
  productIdsToRemove?: string[];
}

/**
 * The CollectionUpdateInput fields that apply a membership change.
 *
 * Shopify applies conditions and selections per source, so the change goes to
 * the collection's own conditions source. Anything else that source holds
 * (type or price conditions, exclusions) is left alone. A collection with
 * several of its own sources is refused, since the change could land on the
 * wrong one.
 */
export function buildMembershipUpdate(sources: CollectionSourceNode[], change: MembershipChange) {
  const { tagRule, productIdsToAdd = [], productIdsToRemove = [] } = change;
  if (!tagRule && productIdsToAdd.length === 0 && productIdsToRemove.length === 0) return {};

  const own = sources.filter((s) => s.__typename === "CollectionConditionsSource" && !s.shareable);

  if (own.length > 1) {
    throw new Error(
      `This collection has ${own.length} product sources (${own.map((s) => `"${s.title}"`).join(", ")}). ` +
        "Change its products in the Shopify admin instead.",
    );
  }

  if (own.length === 0) {
    if (productIdsToRemove.length > 0) {
      throw new Error("This collection has no hand-picked products to remove");
    }
    const created = newSource(tagRule?.tags.length ? tagRule : undefined, productIdsToAdd);
    return created ? { sourcesToCreate: [created] } : {};
  }

  const [source] = own;
  const currentTagConditions = (source.inclusion?.conditions ?? [])
    .filter((c) => c.__typename === "CollectionSourceInclusionConditionProductTag" && c.tagRelation === "TAGGED_WITH")
    .map((c) => c.id);
  const otherConditions = (source.inclusion?.conditions.length ?? 0) - currentTagConditions.length;

  const inclusion = {
    ...(tagRule && currentTagConditions.length > 0 && { conditionsToDelete: currentTagConditions }),
    ...(tagRule && tagRule.tags.length > 0 && { conditionsToCreate: [tagCondition(tagRule)] }),
    // matchType combines the tag rule with other conditions, so only set it when there are none
    ...(tagRule && tagRule.tags.length > 0 && otherConditions === 0 && { matchType: "ALL" }),
    ...(productIdsToAdd.length > 0 && { selectionsToAdd: productSelections(productIdsToAdd) }),
    ...(productIdsToRemove.length > 0 && { selectionsToRemove: productSelections(productIdsToRemove) }),
  };

  return Object.keys(inclusion).length > 0
    ? { sourcesToUpdate: [{ condition: { id: source.id, inclusion } }] }
    : {};
}

/** The sources a collection's products come from. */
export async function fetchCollectionSources(
  client: GraphQLClient,
  collectionId: string,
): Promise<CollectionSourceNode[]> {
  const query = gql`
    #graphql

    query collectionSources($id: ID!) {
      collection(id: $id) {
        id
        sources {
          __typename
          id
          title
          ... on CollectionConditionsSource {
            shareable
            inclusion {
              conditions {
                __typename
                id
                ... on CollectionSourceInclusionConditionProductTag {
                  tagRelation: relation
                }
              }
            }
          }
        }
      }
    }
  `;

  const data = (await client.request(query, { id: collectionId })) as {
    collection: { sources: CollectionSourceNode[] } | null;
  };
  if (!data.collection) {
    throw new Error(`Collection ${collectionId} not found`);
  }
  return data.collection.sources;
}
