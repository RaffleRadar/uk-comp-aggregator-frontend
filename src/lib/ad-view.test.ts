import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AdCode, AdImage, CodeAd, ImageAd } from "./ad-rules";
import {
  AD_DESKTOP_MEDIA,
  AD_LABEL,
  adFrameDocument,
  adImageSources,
  hasSiteLabel,
  pickCodeScreen,
  toImageSource,
} from "./ad-view";

const base = {
  id: "ad-1",
  name: "Apex cash draw",
  placement: "middle" as const,
  startsAt: null,
  endsAt: null,
};

const picture = (name: string, width: number, height: number): AdImage => ({
  url: `https://cdn.example/${name}.png?w=${width}&fit=max&auto=format`,
  width,
  height,
});

const code = (width: number, height: number): AdCode => ({
  html: "<ins></ins>",
  width,
  height,
});

const imageAd = (overrides: Partial<ImageAd> = {}): ImageAd => ({
  ...base,
  kind: "image",
  desktop: picture("desktop", 2320, 266),
  mobile: picture("mobile", 1280, 200),
  href: "https://apex.example/",
  alt: "Win £5,000",
  showLabel: true,
  ...overrides,
});

const codeAd = (overrides: Partial<CodeAd> = {}): CodeAd => ({
  ...base,
  kind: "code",
  desktop: code(728, 90),
  mobile: code(320, 50),
  ...overrides,
});

const widthsOf = (srcSet: string): string[] =>
  srcSet.split(", ").map((entry) => entry.split(" ")[1]);

describe("ad images", () => {
  it("treats tablets as desktop, from 768px", () => {
    assert.equal(AD_DESKTOP_MEDIA, "(min-width: 768px)");
  });

  it("offers smaller versions up to the size of the image", () => {
    const source = toImageSource(picture("desktop", 2320, 266));
    assert.deepEqual(widthsOf(source.srcSet), [
      "640w",
      "1160w",
      "1740w",
      "2320w",
    ]);
  });

  it("never offers a version larger than the image or the same size twice", () => {
    assert.deepEqual(
      widthsOf(toImageSource(picture("a", 1280, 200)).srcSet),
      ["640w", "1160w", "1280w"],
    );
    assert.deepEqual(widthsOf(toImageSource(picture("a", 640, 100)).srcSet), [
      "640w",
    ]);
    assert.deepEqual(widthsOf(toImageSource(picture("a", 300, 50)).srcSet), [
      "300w",
    ]);
  });

  it("changes only the width in the image address", () => {
    const [first] = toImageSource(picture("a", 1280, 200)).srcSet.split(", ");
    assert.equal(
      first,
      "https://cdn.example/a.png?w=640&fit=max&auto=format 640w",
    );
  });

  it("uses the separate mobile image on phones", () => {
    const { desktop, mobile } = adImageSources(imageAd());
    assert.match(desktop.src, /desktop\.png/);
    assert.match(mobile.src, /mobile\.png/);
    assert.deepEqual([desktop.width, desktop.height], [2320, 266]);
    assert.deepEqual([mobile.width, mobile.height], [1280, 200]);
  });

  it("uses the desktop image on phones when there is no mobile image", () => {
    const { desktop, mobile } = adImageSources(imageAd({ mobile: null }));
    assert.deepEqual(mobile, desktop);
  });
});

describe("advertising label", () => {
  it("reads Advertisement", () => {
    assert.equal(AD_LABEL, "Advertisement");
  });

  it("is added unless the image already carries one", () => {
    assert.equal(hasSiteLabel(imageAd({ showLabel: true })), true);
    assert.equal(hasSiteLabel(imageAd({ showLabel: false })), false);
  });

  it("is always added to network ads", () => {
    assert.equal(hasSiteLabel(codeAd()), true);
  });
});

describe("network code size", () => {
  it("shows the desktop code on desktop when it fits", () => {
    assert.equal(pickCodeScreen(codeAd(), true, 1160), "desktop");
    assert.equal(pickCodeScreen(codeAd(), true, 728), "desktop");
  });

  it("falls back to the mobile code when the desktop code does not fit", () => {
    assert.equal(pickCodeScreen(codeAd(), true, 727), "mobile");
  });

  it("never shows the desktop code on phones, even when it fits", () => {
    const small = codeAd({ desktop: code(300, 50), mobile: null });
    assert.equal(pickCodeScreen(small, false, 350), null);
    assert.equal(pickCodeScreen(codeAd(), false, 350), "mobile");
  });

  it("shows nothing when no code fits", () => {
    assert.equal(pickCodeScreen(codeAd(), false, 319), null);
    assert.equal(pickCodeScreen(codeAd({ mobile: null }), true, 700), null);
    assert.equal(pickCodeScreen(codeAd(), false, 0), null);
  });
});

describe("network code document", () => {
  it("keeps the pasted code unchanged", () => {
    const html = '<script>var a = "$&" && 1 < 2;</script>';
    assert.ok(adFrameDocument(html).includes(`<body>${html}</body>`));
  });

  it("is a complete page without margins or scrollbars", () => {
    const page = adFrameDocument("");
    assert.ok(page.startsWith("<!doctype html>"));
    assert.match(page, /<meta charset="utf-8">/);
    assert.match(page, /html,body\{margin:0;padding:0;overflow:hidden\}/);
  });

  it("opens links in a new tab", () => {
    assert.match(adFrameDocument(""), /<base target="_blank">/);
  });
});
