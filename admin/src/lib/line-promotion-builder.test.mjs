import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildLineFlexCarouselMessage,
  buildLineImageCarouselMessage,
  buildLinePromotionMessage,
} from "./line-promotion-builder.ts";

const BASE_URL = "https://shop.example.com";

const SAMPLE_PROMOS = [
  {
    id: "p1",
    title: "โปรโมชัน 3 แถม 1",
    subtitle: "ลดเพิ่ม 10%",
    badgeText: "HOT DEAL",
    description: "สั่งวันนี้รับส่วนลดทันที",
    imageUrl: "/api/uploads/promotions/p1.jpg",
    actionLabel: "คลิกดูรายละเอียดเพิ่มเติมที่นี่",
    actionUrl: "/products",
    startDate: new Date("2026-12-11T00:00:00.000Z"),
    endDate: new Date("2026-12-20T00:00:00.000Z"),
  },
  {
    id: "p2",
    title: "ส่งฟรีทั่วไทย",
    subtitle: null,
    badgeText: null,
    description: null,
    imageUrl: "https://cdn.example.com/p2.jpg",
    actionLabel: "คลิก",
    actionUrl: null,
    startDate: null,
    endDate: null,
  },
];

describe("line-promotion-builder", () => {
  it("builds a valid LINE image_carousel payload with truncated 12-char labels", () => {
    const res = buildLineImageCarouselMessage(SAMPLE_PROMOS, BASE_URL);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.message.type, "template");
      if (res.message.type === "template") {
        assert.equal(res.message.template.type, "image_carousel");
        assert.equal(res.message.template.columns.length, 2);
        const col0 = res.message.template.columns[0];
        assert.equal(col0.imageUrl, "https://shop.example.com/api/uploads/promotions/p1.jpg");
        assert.equal(col0.action.uri, "https://shop.example.com/products");
        assert.ok(col0.action.label.length <= 12);
        const col1 = res.message.template.columns[1];
        assert.equal(col1.action.uri, "https://shop.example.com/promotions/p2");
      }
    }
  });

  it("rejects image_carousel when non-HTTPS URLs or more than 10 cards are provided", () => {
    const httpRes = buildLineImageCarouselMessage(SAMPLE_PROMOS, "http://localhost:3000");
    assert.equal(httpRes.ok, false);

    const tooMany = Array.from({ length: 11 }, (_, idx) => ({
      ...SAMPLE_PROMOS[0],
      id: `p-${idx}`,
    }));
    const limitRes = buildLineImageCarouselMessage(tooMany, BASE_URL);
    assert.equal(limitRes.ok, false);
  });

  it("builds a valid LINE flex carousel payload with hero, body, and CTA footer", () => {
    const res = buildLineFlexCarouselMessage(SAMPLE_PROMOS, BASE_URL);
    assert.equal(res.ok, true);
    if (res.ok && res.message.type === "flex") {
      assert.equal(res.message.contents.type, "carousel");
      assert.equal(res.message.contents.contents.length, 2);
      const firstBubble = res.message.contents.contents[0];
      assert.equal(firstBubble.type, "bubble");
      assert.equal(firstBubble.hero.url, "https://shop.example.com/api/uploads/promotions/p1.jpg");
      assert.equal(firstBubble.footer.contents[0].action.uri, "https://shop.example.com/products");
    }
  });

  it("dispatches correctly via buildLinePromotionMessage", () => {
    const imgMsg = buildLinePromotionMessage("image_carousel", SAMPLE_PROMOS, BASE_URL);
    assert.equal(imgMsg.ok, true);
    if (imgMsg.ok) assert.equal(imgMsg.message.type, "template");

    const flexMsg = buildLinePromotionMessage("flex_carousel", SAMPLE_PROMOS, BASE_URL);
    assert.equal(flexMsg.ok, true);
    if (flexMsg.ok) assert.equal(flexMsg.message.type, "flex");
  });

  it("appends promotionId automatically when actionUrl links directly to /product/[id]", () => {
    const productPromo = [
      {
        ...SAMPLE_PROMOS[0],
        id: "promo-1415",
        actionUrl: "/product/prod-pork",
      },
    ];

    const imgRes = buildLineImageCarouselMessage(productPromo, BASE_URL);
    assert.equal(imgRes.ok, true);
    if (imgRes.ok && imgRes.message.type === "template") {
      assert.equal(
        imgRes.message.template.columns[0].action.uri,
        "https://shop.example.com/product/prod-pork?promotionId=promo-1415"
      );
    }

    const flexRes = buildLineFlexCarouselMessage(productPromo, BASE_URL);
    assert.equal(flexRes.ok, true);
    if (flexRes.ok && flexRes.message.type === "flex") {
      assert.equal(
        flexRes.message.contents.contents[0].hero.action.uri,
        "https://shop.example.com/product/prod-pork?promotionId=promo-1415"
      );
    }
  });
});
