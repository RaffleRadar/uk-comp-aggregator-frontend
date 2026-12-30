import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Ad } from "./ad-rules";
import {
  AD_CLOCK_STEP_MS,
  AD_PAGE_HORIZON_MS,
  adClock,
  adsForPage,
  pickAd,
  topAdSlot,
} from "./ad-slot";

const NOW = Date.parse("2027-01-10T12:00:00Z");

const ad = (id: string, startsAt?: string, endsAt?: string): Ad => ({
  id,
  name: id,
  placement: "middle",
  startsAt: startsAt ?? null,
  endsAt: endsAt ?? null,
  kind: "image",
  desktop: { url: "https://cdn.example/d.png", width: 2320, height: 266 },
  mobile: null,
  href: "https://apex.example/",
  alt: id,
  showLabel: true,
});

describe("ad under the header", () => {
  it("is mobile only where the page has its own desktop place", () => {
    assert.equal(topAdSlot("/"), "mobile");
    assert.equal(topAdSlot("/competitions"), "mobile");
    assert.equal(topAdSlot("/competitions/"), "mobile");
    assert.equal(topAdSlot(""), "mobile");
  });

  it("spans the full page width on competition and recent draw pages", () => {
    assert.equal(topAdSlot("/competitions/win-a-bmw"), "wide");
    assert.equal(topAdSlot("/recent-draws"), "wide");
    assert.equal(topAdSlot("/recent-draws/2026"), "wide");
  });

  it("matches the content width on the other public pages", () => {
    for (const path of [
      "/prizes",
      "/prizes/rolex-submariner",
      "/operators",
      "/operators/botb",
      "/reviews/capital-carp",
      "/blog",
      "/offers",
      "/weekly-radar/2027-01-04",
      "/how-it-works",
      "/contact",
      "/search",
      "/win-a-car",
    ]) {
      assert.equal(topAdSlot(path), "content", path);
    }
  });

  it("is absent on newsletter and saved search service pages", () => {
    assert.equal(topAdSlot("/newsletter/confirm"), "none");
    assert.equal(topAdSlot("/newsletter/unsubscribe"), "none");
    assert.equal(topAdSlot("/saved-searches/unsubscribe"), "none");
  });

  it("does not mistake a page for a section that only shares its start", () => {
    assert.equal(topAdSlot("/competitions-ending-today"), "content");
    assert.equal(topAdSlot("/newsletter-archive"), "content");
    assert.equal(topAdSlot("/recent-draws-2026"), "content");
  });

  it("ignores the query string and a trailing slash", () => {
    assert.equal(topAdSlot("/competitions?sortBy=endsAt"), "mobile");
    assert.equal(topAdSlot("/prizes/"), "content");
    assert.equal(topAdSlot("/newsletter/confirm/?token=1"), "none");
    assert.equal(topAdSlot("/competitions#top"), "mobile");
    assert.equal(topAdSlot("/competitions//"), "mobile");
  });
});

describe("ad clock", () => {
  it("moves in whole minutes", () => {
    assert.equal(AD_CLOCK_STEP_MS, 60_000);
    assert.equal(adClock(NOW), NOW);
    assert.equal(adClock(NOW + 59_999), NOW);
    assert.equal(adClock(NOW + 60_000), NOW + 60_000);
  });
});

describe("ad shown in a section", () => {
  it("is the first ad when all are live", () => {
    assert.equal(pickAd([ad("a"), ad("b")], NOW)?.id, "a");
  });

  it("skips an ad that has not started", () => {
    const ads = [ad("a", "2027-01-10T12:00:01Z"), ad("b")];
    assert.equal(pickAd(ads, NOW)?.id, "b");
    assert.equal(pickAd(ads, NOW + 1000)?.id, "a");
  });

  it("skips an ad that has ended", () => {
    const ads = [ad("a", undefined, "2027-01-10T12:00:00Z"), ad("b")];
    assert.equal(pickAd(ads, NOW - 1)?.id, "a");
    assert.equal(pickAd(ads, NOW)?.id, "b");
  });

  it("is nothing when there are no ads or none is live", () => {
    assert.equal(pickAd([], NOW), null);
    assert.equal(pickAd([ad("a", "2027-02-01T00:00:00Z")], NOW), null);
    assert.equal(pickAd([ad("a", undefined, "2027-01-01T00:00:00Z")], NOW), null);
  });
});

describe("ads sent with a page", () => {
  const ids = (ads: Ad[]) => adsForPage(ads, NOW).map((item) => item.id);

  it("include live ads and ads starting within two hours", () => {
    assert.equal(AD_PAGE_HORIZON_MS, 7_200_000);
    const ads = [
      ad("live"),
      ad("soon", "2027-01-10T13:59:59Z"),
      ad("edge", "2027-01-10T14:00:00Z"),
    ];
    assert.deepEqual(ids(ads), ["live", "soon", "edge"]);
  });

  it("leave out ads that start later or have ended", () => {
    const ads = [
      ad("later", "2027-01-10T14:00:01Z"),
      ad("ended", undefined, "2027-01-10T12:00:00Z"),
      ad("over-before-start", "2027-01-10T13:00:00Z", "2027-01-10T11:00:00Z"),
    ];
    assert.deepEqual(ids(ads), []);
  });

  it("keep an ad that ends within the two hours", () => {
    assert.deepEqual(ids([ad("short", undefined, "2027-01-10T12:30:00Z")]), [
      "short",
    ]);
  });

  it("do not carry the internal name, and keep the rest and the order", () => {
    const dated = ad("b", "2027-01-10T13:00:00Z", "2027-01-11T00:00:00Z");
    const [first, second] = adsForPage([dated, ad("a")], NOW);
    assert.equal(first.name, "");
    assert.deepEqual({ ...first, name: "b" }, dated);
    assert.equal(second.id, "a");
  });
});
