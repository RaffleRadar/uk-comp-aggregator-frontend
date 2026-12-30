import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAX_AD_CODE_LENGTH,
  codeSizeError,
  isAdLive,
  safeAdUrl,
  toAd,
  type Ad,
  type AdDocument,
  type AdImageField,
  type AdImageUrlBuilder,
} from "./ad-rules";

const image = (width: number, height: number): AdImageField => ({
  asset: { _ref: `image-${width}x${height}` },
  dimensions: { width, height },
});

const buildUrl: AdImageUrlBuilder = (_field, width) =>
  `https://cdn.example/ad.png?w=${width}`;

const imageDoc = (overrides: Partial<AdDocument> = {}): AdDocument => ({
  _id: "ad-1",
  name: "Apex cash draw",
  adType: "image",
  desktopImage: image(2320, 266),
  url: "https://apex.example/offer",
  ...overrides,
});

const codeDoc = (overrides: Partial<AdDocument> = {}): AdDocument => ({
  _id: "ad-2",
  name: "Network",
  adType: "code",
  desktopCode: '<ins data-slot="1"></ins>',
  desktopCodeWidth: 728,
  desktopCodeHeight: 90,
  ...overrides,
});

const build = (doc: AdDocument): Ad | null => toAd(doc, "middle", buildUrl);

describe("image ads", () => {
  it("builds an image ad with desktop and mobile images", () => {
    const ad = build(imageDoc({ mobileImage: image(1280, 200) }));
    assert.ok(ad && ad.kind === "image");
    assert.deepEqual(ad.desktop, {
      url: "https://cdn.example/ad.png?w=2320",
      width: 2320,
      height: 266,
    });
    assert.deepEqual(ad.mobile, {
      url: "https://cdn.example/ad.png?w=1280",
      width: 1280,
      height: 200,
    });
    assert.equal(ad.href, "https://apex.example/offer");
    assert.equal(ad.placement, "middle");
  });

  it("leaves mobile empty when no mobile image is uploaded", () => {
    const ad = build(imageDoc());
    assert.ok(ad && ad.kind === "image");
    assert.equal(ad.mobile, null);
  });

  it("caps an oversized upload at 2320px and keeps its proportions", () => {
    const ad = build(imageDoc({ desktopImage: image(4640, 532) }));
    assert.ok(ad && ad.kind === "image");
    assert.equal(ad.desktop.width, 2320);
    assert.equal(ad.desktop.height, 266);
    assert.equal(ad.desktop.url, "https://cdn.example/ad.png?w=2320");
  });

  it("does not enlarge a small upload", () => {
    const ad = build(imageDoc({ desktopImage: image(1160, 133) }));
    assert.ok(ad && ad.kind === "image");
    assert.equal(ad.desktop.width, 1160);
    assert.equal(ad.desktop.height, 133);
  });

  it("uses the name as the description when none is given", () => {
    const named = build(imageDoc({ name: "  Apex cash draw  " }));
    const described = build(imageDoc({ alt: " Win £5,000 " }));
    assert.ok(named && named.kind === "image");
    assert.ok(described && described.kind === "image");
    assert.equal(named.alt, "Apex cash draw");
    assert.equal(described.alt, "Win £5,000");
  });

  it("shows the site label unless the image already carries one", () => {
    const plain = build(imageDoc());
    const unset = build(imageDoc({ labelInImage: false }));
    const labelled = build(imageDoc({ labelInImage: true }));
    assert.ok(plain && plain.kind === "image");
    assert.ok(unset && unset.kind === "image");
    assert.ok(labelled && labelled.kind === "image");
    assert.equal(plain.showLabel, true);
    assert.equal(unset.showLabel, true);
    assert.equal(labelled.showLabel, false);
  });

  it("drops an image ad without an image, dimensions or link", () => {
    assert.equal(build(imageDoc({ desktopImage: null })), null);
    assert.equal(
      build(imageDoc({ desktopImage: { asset: { _ref: "x" } } })),
      null,
    );
    assert.equal(build(imageDoc({ url: null })), null);
    assert.equal(build(imageDoc({ url: "   " })), null);
  });

  it("drops an image ad whose image address cannot be built", () => {
    assert.equal(
      toAd(imageDoc(), "middle", () => null),
      null,
    );
  });

  it("drops an image with dimensions but no uploaded file", () => {
    assert.equal(
      build(
        imageDoc({
          desktopImage: { dimensions: { width: 2320, height: 266 } },
        }),
      ),
      null,
    );
  });

  it("drops an image whose dimensions are not real numbers", () => {
    for (const width of [Number.NaN, Number.POSITIVE_INFINITY, 0, -10]) {
      const desktopImage = {
        asset: { _ref: "x" },
        dimensions: { width, height: 266 },
      };
      assert.equal(build(imageDoc({ desktopImage })), null);
    }
  });

  it("never returns a zero width or height", () => {
    const thin = build(imageDoc({ desktopImage: image(4640, 0.4) }));
    const tiny = build(imageDoc({ desktopImage: image(0.4, 0.4) }));
    assert.ok(thin && thin.kind === "image");
    assert.ok(tiny && tiny.kind === "image");
    assert.equal(thin.desktop.height, 1);
    assert.equal(tiny.desktop.width, 1);
    assert.equal(tiny.desktop.height, 1);
  });

  it("falls back to Advertisement when the name is missing", () => {
    const ad = build(imageDoc({ name: "   " }));
    assert.ok(ad && ad.kind === "image");
    assert.equal(ad.name, "Advertisement");
    assert.equal(ad.alt, "Advertisement");
  });

  it("survives fields of the wrong type", () => {
    const odd = { name: 5, alt: 7, url: 9 } as unknown as Partial<AdDocument>;
    assert.equal(build(imageDoc(odd)), null);
    const named = build(
      imageDoc({ name: 5, alt: 7 } as unknown as Partial<AdDocument>),
    );
    assert.ok(named && named.kind === "image");
    assert.equal(named.alt, "Advertisement");
    assert.equal(
      build(codeDoc({ desktopCode: 123 } as unknown as Partial<AdDocument>)),
      null,
    );
  });

  it("treats a document without an ad type as an image ad", () => {
    const ad = build(imageDoc({ adType: undefined }));
    assert.ok(ad && ad.kind === "image");
  });
});

describe("links", () => {
  it("accepts http and https links and trims them", () => {
    assert.equal(
      safeAdUrl(" https://a.example/x?ref=rr "),
      "https://a.example/x?ref=rr",
    );
    assert.equal(safeAdUrl("http://a.example"), "http://a.example/");
  });

  it("rejects script, data and malformed links", () => {
    assert.equal(safeAdUrl("javascript:alert(1)"), null);
    assert.equal(safeAdUrl("data:text/html,<b>x</b>"), null);
    assert.equal(safeAdUrl("apex.example/offer"), null);
    assert.equal(safeAdUrl(""), null);
    assert.equal(safeAdUrl(undefined), null);
    assert.equal(build(imageDoc({ url: "javascript:alert(1)" })), null);
  });

  it("rejects links that carry a user name or password", () => {
    assert.equal(safeAdUrl("https://user:pw@a.example/"), null);
    assert.equal(safeAdUrl("https://user@a.example/"), null);
  });
});

describe("network code ads", () => {
  it("builds a code ad with desktop and mobile code", () => {
    const ad = build(
      codeDoc({
        mobileCode: ' <ins data-slot="2"></ins> ',
        mobileCodeWidth: 320,
        mobileCodeHeight: 50,
      }),
    );
    assert.ok(ad && ad.kind === "code");
    assert.deepEqual(ad.desktop, {
      html: '<ins data-slot="1"></ins>',
      width: 728,
      height: 90,
    });
    assert.deepEqual(ad.mobile, {
      html: '<ins data-slot="2"></ins>',
      width: 320,
      height: 50,
    });
  });

  it("leaves mobile empty when there is no mobile code or size", () => {
    const noCode = build(codeDoc());
    const noSize = build(codeDoc({ mobileCode: "<ins></ins>" }));
    assert.ok(noCode && noCode.kind === "code");
    assert.ok(noSize && noSize.kind === "code");
    assert.equal(noCode.mobile, null);
    assert.equal(noSize.mobile, null);
  });

  it("drops a code ad with empty code, no size or oversized code", () => {
    assert.equal(build(codeDoc({ desktopCode: "   " })), null);
    assert.equal(build(codeDoc({ desktopCodeWidth: null })), null);
    assert.equal(build(codeDoc({ desktopCodeHeight: 0 })), null);
    assert.equal(
      build(codeDoc({ desktopCode: "x".repeat(MAX_AD_CODE_LENGTH + 1) })),
      null,
    );
  });

  it("accepts code of exactly the maximum length", () => {
    const ad = build(codeDoc({ desktopCode: "x".repeat(MAX_AD_CODE_LENGTH) }));
    assert.ok(ad && ad.kind === "code");
    assert.equal(ad.desktop.html.length, MAX_AD_CODE_LENGTH);
  });

  it("drops code whose size is fractional or outside the allowed range", () => {
    assert.equal(build(codeDoc({ desktopCodeWidth: 300.5 })), null);
    assert.equal(build(codeDoc({ desktopCodeWidth: 1161 })), null);
    assert.equal(build(codeDoc({ desktopCodeHeight: 29 })), null);
    const wideMobile = build(
      codeDoc({
        mobileCode: "<ins></ins>",
        mobileCodeWidth: 728,
        mobileCodeHeight: 50,
      }),
    );
    assert.ok(wideMobile && wideMobile.kind === "code");
    assert.equal(wideMobile.mobile, null);
  });

  it("checks code sizes against the limits of each screen", () => {
    assert.equal(codeSizeError("desktop", "width", 728), null);
    assert.equal(codeSizeError("desktop", "width", 120), null);
    assert.equal(codeSizeError("desktop", "width", 1160), null);
    assert.equal(codeSizeError("desktop", "height", 600), null);
    assert.equal(codeSizeError("mobile", "width", 360), null);
    assert.equal(codeSizeError("mobile", "height", 30), null);
    assert.equal(
      codeSizeError("desktop", "width", 119),
      "Use a value from 120 to 1160.",
    );
    assert.equal(
      codeSizeError("desktop", "height", 601),
      "Use a value from 30 to 600.",
    );
    assert.equal(
      codeSizeError("mobile", "width", 361),
      "Use a value from 120 to 360.",
    );
    assert.equal(
      codeSizeError("mobile", "height", 301),
      "Use a value from 30 to 300.",
    );
    assert.equal(
      codeSizeError("desktop", "width", 90.5),
      "Use a whole number.",
    );
    assert.equal(
      codeSizeError("desktop", "width", undefined),
      "Use a whole number.",
    );
    assert.equal(
      codeSizeError("desktop", "width", "728"),
      "Use a whole number.",
    );
  });
});

describe("schedule", () => {
  const scheduled = build(
    imageDoc({
      startsAt: "2027-01-10T00:00:00Z",
      endsAt: "2027-01-20T00:00:00Z",
    }),
  );
  const at = (value: string) => new Date(value).getTime();

  it("is live only between its start and end", () => {
    assert.ok(scheduled);
    assert.equal(isAdLive(scheduled, at("2027-01-09T23:59:59Z")), false);
    assert.equal(isAdLive(scheduled, at("2027-01-10T00:00:00Z")), true);
    assert.equal(isAdLive(scheduled, at("2027-01-15T12:00:00Z")), true);
    assert.equal(isAdLive(scheduled, at("2027-01-20T00:00:00Z")), false);
    assert.equal(isAdLive(scheduled, at("2027-01-21T00:00:00Z")), false);
  });

  it("is always live without dates and ignores an unreadable date", () => {
    const open = build(imageDoc());
    const brokenStart = build(imageDoc({ startsAt: "not a date" }));
    const brokenEnd = build(imageDoc({ endsAt: "not a date" }));
    assert.ok(open && brokenStart && brokenEnd);
    assert.equal(isAdLive(open, at("2027-01-15T12:00:00Z")), true);
    assert.equal(isAdLive(brokenStart, at("2027-01-15T12:00:00Z")), true);
    assert.equal(isAdLive(brokenEnd, at("2027-01-15T12:00:00Z")), true);
  });

  it("honours a start without an end and an end without a start", () => {
    const startOnly = build(imageDoc({ startsAt: "2027-01-10T00:00:00Z" }));
    const endOnly = build(imageDoc({ endsAt: "2027-01-20T00:00:00Z" }));
    assert.ok(startOnly && endOnly);
    assert.equal(isAdLive(startOnly, at("2027-01-01T00:00:00Z")), false);
    assert.equal(isAdLive(startOnly, at("2028-01-01T00:00:00Z")), true);
    assert.equal(isAdLive(endOnly, at("2027-01-01T00:00:00Z")), true);
    assert.equal(isAdLive(endOnly, at("2028-01-01T00:00:00Z")), false);
  });
});
