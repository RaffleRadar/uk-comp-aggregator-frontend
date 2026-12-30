import { defineField, defineType } from "sanity";
import {
  MAX_AD_ALT_LENGTH,
  MAX_AD_CODE_LENGTH,
  codeSizeError,
  safeAdUrl,
  type AdDimension,
  type AdScreen,
} from "@/lib/ad-rules";

type AdDocument = {
  adType?: string;
  startsAt?: string;
  mobileCode?: string;
};

const PLACEMENTS = [{ title: "Middle Ad", value: "middle" }];

function isCodeAd(document: unknown): boolean {
  return (document as AdDocument | undefined)?.adType === "code";
}

function hasText(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function codeError(value: unknown, isRequired: boolean): true | string {
  if (!hasText(value)) return isRequired ? "Paste the desktop code." : true;
  return (value as string).trim().length > MAX_AD_CODE_LENGTH
    ? "Keep the code under 20,000 characters."
    : true;
}

function sizeError(
  screen: AdScreen,
  dimension: AdDimension,
  value: unknown,
  document: unknown,
): true | string {
  if (!isCodeAd(document)) return true;
  const isRequired =
    screen === "desktop" ||
    hasText((document as AdDocument | undefined)?.mobileCode);
  if (value === undefined || value === null) {
    return isRequired ? `Add the ${dimension}.` : true;
  }
  return codeSizeError(screen, dimension, value) ?? true;
}

const dateOptions = {
  dateFormat: "D MMM YYYY",
  timeFormat: "HH:mm",
  timeStep: 15,
};

export const ad = defineType({
  name: "ad",
  title: "Ad",
  type: "document",
  fieldsets: [
    {
      name: "desktopCodeSize",
      title: "Desktop ad size",
      options: { columns: 2 },
      hidden: ({ document }) => !isCodeAd(document),
    },
    {
      name: "mobileCodeSize",
      title: "Mobile ad size",
      options: { columns: 2 },
      hidden: ({ document }) => !isCodeAd(document),
    },
    {
      name: "schedule",
      title: "Schedule",
      options: { columns: 2 },
    },
  ],
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      description:
        "For your own reference, for example Apex £5,000 cash draw. Also used as the image description when that is left empty.",
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: "placement",
      title: "Section",
      type: "string",
      options: {
        list: PLACEMENTS,
        layout: "radio",
      },
      initialValue: "middle",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "adType",
      title: "Ad type",
      type: "string",
      options: {
        list: [
          { title: "Image", value: "image" },
          { title: "Network code", value: "code" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "image",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "desktopImage",
      title: "Desktop image",
      type: "image",
      options: { hotspot: false },
      description: "2320 x 266px. Shown on desktop and tablet.",
      hidden: ({ document }) => isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) =>
          isCodeAd(context.document) || value?.asset
            ? true
            : "Add the desktop image.",
        ),
    }),
    defineField({
      name: "mobileImage",
      title: "Mobile image",
      type: "image",
      options: { hotspot: false },
      description:
        "1280 x 200px. Shown on phones. If left empty, the desktop image is scaled down to fit.",
      hidden: ({ document }) => isCodeAd(document),
    }),
    defineField({
      name: "url",
      title: "Link",
      type: "string",
      description:
        "Where the ad goes when clicked. The full address, starting with https://",
      hidden: ({ document }) => isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) => {
          if (isCodeAd(context.document)) return true;
          if (!hasText(value)) return "Add the link.";
          return safeAdUrl(value)
            ? true
            : "Use the full address, starting with https://";
        }),
    }),
    defineField({
      name: "alt",
      title: "Image description",
      type: "string",
      description:
        "Optional. A few words on what the ad offers, read out by screen readers. The name is used when left empty.",
      hidden: ({ document }) => isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) =>
          isCodeAd(context.document) ||
          !hasText(value) ||
          (value as string).trim().length <= MAX_AD_ALT_LENGTH
            ? true
            : `Keep it under ${MAX_AD_ALT_LENGTH} characters.`,
        ),
    }),
    defineField({
      name: "labelInImage",
      title: "The image already has an Advertisement or Sponsored label",
      type: "boolean",
      description: "When off, the site adds a small Advertisement label above the image.",
      initialValue: false,
      hidden: ({ document }) => isCodeAd(document),
    }),
    defineField({
      name: "desktopCode",
      title: "Desktop code",
      type: "text",
      rows: 6,
      description:
        "The ad code from the network for desktop, pasted exactly as provided. Network ads are shown only to visitors who accepted cookies. Where the ad does not fit, the mobile code is used instead, or nothing is shown if there is none.",
      hidden: ({ document }) => !isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) =>
          isCodeAd(context.document) ? codeError(value, true) : true,
        ),
    }),
    defineField({
      name: "desktopCodeWidth",
      title: "Width (px)",
      type: "number",
      fieldset: "desktopCodeSize",
      initialValue: 728,
      hidden: ({ document }) => !isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) =>
          sizeError("desktop", "width", value, context.document),
        ),
    }),
    defineField({
      name: "desktopCodeHeight",
      title: "Height (px)",
      type: "number",
      fieldset: "desktopCodeSize",
      initialValue: 90,
      hidden: ({ document }) => !isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) =>
          sizeError("desktop", "height", value, context.document),
        ),
    }),
    defineField({
      name: "mobileCode",
      title: "Mobile code",
      type: "text",
      rows: 6,
      description:
        "The ad code for phones. Network ads do not scale down, so without it this ad is not shown on phones. 320px wide fits most phones, wider ads are hidden on narrow ones.",
      hidden: ({ document }) => !isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) =>
          isCodeAd(context.document) ? codeError(value, false) : true,
        ),
    }),
    defineField({
      name: "mobileCodeWidth",
      title: "Width (px)",
      type: "number",
      fieldset: "mobileCodeSize",
      initialValue: 320,
      hidden: ({ document }) => !isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) =>
          sizeError("mobile", "width", value, context.document),
        ),
    }),
    defineField({
      name: "mobileCodeHeight",
      title: "Height (px)",
      type: "number",
      fieldset: "mobileCodeSize",
      initialValue: 50,
      hidden: ({ document }) => !isCodeAd(document),
      validation: (rule) =>
        rule.custom((value, context) =>
          sizeError("mobile", "height", value, context.document),
        ),
    }),
    defineField({
      name: "startsAt",
      title: "Starts",
      type: "datetime",
      fieldset: "schedule",
      description: "Optional. Enter UK time.",
      options: dateOptions,
    }),
    defineField({
      name: "endsAt",
      title: "Ends",
      type: "datetime",
      fieldset: "schedule",
      description: "Optional. Enter UK time.",
      options: dateOptions,
      validation: (rule) =>
        rule.custom((value, context) => {
          const startsAt = (context.document as AdDocument | undefined)
            ?.startsAt;
          if (!value || !startsAt) return true;
          return new Date(value).getTime() > new Date(startsAt).getTime()
            ? true
            : "The end has to be after the start.";
        }),
    }),
    defineField({
      name: "isActive",
      title: "Show on the site",
      type: "boolean",
      initialValue: true,
    }),
  ],
  orderings: [
    {
      title: "Newest first",
      name: "createdDesc",
      by: [{ field: "_createdAt", direction: "desc" }],
    },
    {
      title: "Name A–Z",
      name: "nameAsc",
      by: [{ field: "name", direction: "asc" }],
    },
  ],
  preview: {
    select: {
      title: "name",
      placement: "placement",
      adType: "adType",
      isActive: "isActive",
      startsAt: "startsAt",
      endsAt: "endsAt",
      media: "desktopImage",
    },
    prepare({ title, placement, adType, isActive, startsAt, endsAt, media }) {
      const now = Date.now();
      const status =
        isActive === false
          ? "Off"
          : endsAt && new Date(endsAt).getTime() <= now
            ? "Ended"
            : startsAt && new Date(startsAt).getTime() > now
              ? "Scheduled"
              : "Live";
      const section = PLACEMENTS.find((item) => item.value === placement);
      return {
        title,
        subtitle: [
          section?.title,
          adType === "code" ? "Network code" : "Image",
          status,
        ]
          .filter(Boolean)
          .join(" · "),
        media: adType === "code" ? undefined : media,
      };
    },
  },
});
