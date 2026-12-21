import { defineField } from "sanity";

export const contentPageBuilderBlockTypes = [
  "richTextBlock",
  "scaffold",
  "hubspotForm",
  "reviews",
  "video",
  "locationMap",
  "muxVideoHero",
  "transportation",
  "programs",
  "lunch",
  "testimonials",
  "interactiveMap",
  // page-builder-generator:content-types
] as const;

const generalOnlyPageBuilderBlockTypes = [
  "formsparkForm",
  // page-builder-generator:general-types
] as const;

const homeOnlyPageBuilderBlockTypes = [
  // page-builder-generator:home-types
] as const;

export const generalPageBuilderBlockTypes = [
  ...generalOnlyPageBuilderBlockTypes,
  ...contentPageBuilderBlockTypes,
] as const;

export const pageBuilderBlockTypes = generalPageBuilderBlockTypes;
export const homePagePageBuilderBlockTypes = [
  ...homeOnlyPageBuilderBlockTypes,
  ...contentPageBuilderBlockTypes,
] as const;

type PageBuilderBlockType =
  | (typeof generalPageBuilderBlockTypes)[number]
  | (typeof homePagePageBuilderBlockTypes)[number];

// The block types with a Studio grid thumbnail at
// studio/static/images/preview/<type>.jpg.
const previewBlockTypes = new Set<string>([
  "richTextBlock",
  "scaffold",
  "formsparkForm",
  "hubspotForm",
  "reviews",
  "video",
  "locationMap",
  "muxVideoHero",
  "transportation",
  "programs",
  "lunch",
  "testimonials",
  "interactiveMap",
  // page-builder-generator:preview-types
]);

export function getPageBuilderPreviewImageUrl(schemaTypeName: string) {
  return previewBlockTypes.has(schemaTypeName)
    ? `/static/images/preview/${schemaTypeName}.jpg`
    : undefined;
}

// The insert menu groups sections by kind. A section that is not named here
// is in Basic, so a new section appears in the menu without a change here.
const insertMenuGroupTitles: Record<string, string> = {
  muxVideoHero: "Media",
  video: "Media",
  interactiveMap: "Media",
  locationMap: "Media",
  programs: "Camp information",
  transportation: "Camp information",
  lunch: "Camp information",
  testimonials: "Reviews",
  reviews: "Reviews",
  hubspotForm: "Forms",
  formsparkForm: "Forms",
};

export function getInsertMenuGroupTitle(schemaTypeName: string) {
  return insertMenuGroupTitles[schemaTypeName] ?? "Basic";
}

export function getInsertMenuGroups(blockTypes: readonly string[]) {
  const groups = new Map<string, string[]>();
  for (const type of blockTypes) {
    const title = getInsertMenuGroupTitle(type);
    groups.set(title, [...(groups.get(title) ?? []), type]);
  }
  return [...groups].map(([title, of]) => ({
    name: title.toLowerCase().replace(/\s+/g, "-"),
    title,
    of,
  }));
}

function createBlocksField(blockTypes: readonly PageBuilderBlockType[]) {
  return defineField({
    name: "blocks",
    title: "Page sections",
    type: "array",
    group: "content",
    of: blockTypes.map((type) => ({ type })),
    options: {
      insertMenu: {
        groups: getInsertMenuGroups(blockTypes),
        views: [
          // Grid first: Sanity opens the menu in the first view listed.
          { name: "grid", previewImageUrl: getPageBuilderPreviewImageUrl },
          { name: "list" },
        ],
      },
    },
  });
}

// Replaced Scaffolds move here. The archive accepts the same block types as
// `blocks`, so a section can move back without losing data. The Website never
// queries or renders it.
export const blocksArchiveFieldset = {
  name: "blocksArchive",
  title: "Archived sections",
  options: { collapsible: true, collapsed: true },
} as const;

function createBlocksArchiveField(blockTypes: readonly PageBuilderBlockType[]) {
  return defineField({
    name: "blocksArchive",
    title: "Archived sections",
    description:
      "Scaffolds and other sections that were replaced. Nothing here appears on the Website.",
    type: "array",
    group: "content",
    fieldset: blocksArchiveFieldset.name,
    of: blockTypes.map((type) => ({ type })),
  });
}

export const blocksField = createBlocksField(generalPageBuilderBlockTypes);
export const blocksArchiveField = createBlocksArchiveField(
  generalPageBuilderBlockTypes,
);
export const contentBlocksField = createBlocksField(
  contentPageBuilderBlockTypes,
);
export const contentBlocksArchiveField = createBlocksArchiveField(
  contentPageBuilderBlockTypes,
);
export const homePageBlocksField = createBlocksField(
  homePagePageBuilderBlockTypes,
);
export const homePageBlocksArchiveField = createBlocksArchiveField(
  homePagePageBuilderBlockTypes,
);
