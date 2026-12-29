import { describe, expect, it } from "vitest";

import { generateBlogCardHTML } from "./blogCardHtml";
import type { OGPData } from "./ogp";

const baseData: OGPData = {
  url: "https://example.com/article?a=1&b=2",
  title: "記事タイトル",
  description: "記事の説明",
  image: "https://example.com/image.png?a=1&b=2",
  siteName: "サイト名",
  fallback: false,
};

function renderCard(data: OGPData): HTMLElement {
  const container = document.createElement("div");
  container.innerHTML = generateBlogCardHTML(data);
  return container;
}

describe("generateBlogCardHTML", () => {
  it("通常のOGPをカードとして表示する", () => {
    const card = renderCard(baseData);

    expect(card.querySelector("a")?.getAttribute("href")).toBe(baseData.url);
    expect(card.querySelector("img")?.getAttribute("src")).toBe(baseData.image);
    expect(card.textContent).toContain(baseData.title);
    expect(card.textContent).toContain(baseData.description);
    expect(card.textContent).toContain(baseData.siteName);
  });

  it("外部のタイトル・説明・サイト名をHTMLとして解釈しない", () => {
    const card = renderCard({
      ...baseData,
      title: '<img src=x onerror="alert(1)">',
      description: "<script>alert(2)</script>",
      siteName: "<b>サイト</b>",
      image: undefined,
    });

    expect(card.querySelector("img, script, b")).toBeNull();
    expect(card.textContent).toContain('<img src=x onerror="alert(1)">');
    expect(card.textContent).toContain("<script>alert(2)</script>");
    expect(card.textContent).toContain("<b>サイト</b>");
  });

  it("リンク・画像URLや画像の代替テキストから属性を注入できない", () => {
    const card = renderCard({
      ...baseData,
      url: 'https://example.com/" onmouseover="alert(1)',
      image: 'https://example.com/" onerror="alert(2)',
      title: '" onerror="alert(3)',
    });

    expect(card.querySelector("[onmouseover], [onerror]")).toBeNull();
    expect(card.querySelector("a")?.getAttribute("href")).toBe(
      'https://example.com/" onmouseover="alert(1)'
    );
    expect(card.querySelector("img")?.getAttribute("alt")).toBe('" onerror="alert(3)のサムネイル');
  });

  it.each(["javascript:alert(1)", "data:text/html,hello", "not a url"])(
    "不正なリンクURL %s はリンクとして出力しない",
    (url) => {
      const card = renderCard({ ...baseData, url });
      expect(card.querySelector("a")).toBeNull();
    }
  );

  it.each(["javascript:alert(1)", "data:text/html,hello", "//example.com/image.png"])(
    "不正な画像URL %s は表示しない",
    (image) => {
      const card = renderCard({ ...baseData, image });
      expect(card.querySelector("img")).toBeNull();
      expect(card.querySelector("a")).not.toBeNull();
    }
  );

  it("OGP取得失敗時もURLを安全にリンクとして表示する", () => {
    const url = 'https://example.com/" onmouseover="alert(1)';
    const card = renderCard({ ...baseData, url, fallback: true });

    expect(card.querySelector("[onmouseover]")).toBeNull();
    expect(card.querySelector("a")?.getAttribute("href")).toBe(url);
    expect(card.textContent).toBe(url);
  });

  it("OGP取得失敗時も不正なURLはリンクにしない", () => {
    const card = renderCard({ ...baseData, url: "javascript:alert(1)", fallback: true });

    expect(card.querySelector("a")).toBeNull();
    expect(card.textContent).toBe("javascript:alert(1)");
  });
});
