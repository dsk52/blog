import { describe, expect, it } from "vitest";

import { md } from "@/libs/markdown-it";
import { extractBlogCardUrls, replaceBlogCardUrls } from "./blogCard";
import { generateBlogCardHTML } from "./blogCardHtml";

describe("extractBlogCardUrls", () => {
  it("aタグでhref属性とテキストが同じURLの場合、正しく抽出する", () => {
    const html = '<p><a href="https://example.com">https://example.com</a></p>';
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      url: "https://example.com",
      fullMatch: '<a href="https://example.com">https://example.com</a>',
    });
  });

  it("複数のURLが含まれている場合、すべて抽出する", () => {
    const html = `
      <p><a href="https://example.com">https://example.com</a></p>
      <p><a href="https://google.com">https://google.com</a></p>
    `;
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(2);
    expect(result[0].url).toBe("https://example.com");
    expect(result[1].url).toBe("https://google.com");
  });

  it("href属性とテキストが異なる場合は抽出しない", () => {
    const html = '<p><a href="https://example.com">サンプルサイト</a></p>';
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(0);
  });

  it("httpURLも正しく抽出する", () => {
    const html = '<p><a href="http://example.com">http://example.com</a></p>';
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(1);
    expect(result[0].url).toBe("http://example.com");
  });

  it("aタグがない場合は抽出しない", () => {
    const html = "<p>https://example.com</p>";
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(0);
  });

  it("シングルクォートのhref属性も正しく処理する", () => {
    const html = "<p><a href='https://example.com'>https://example.com</a></p>";
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(1);
    expect(result[0].url).toBe("https://example.com");
  });

  it("クォートなしのhref属性も正しく処理する", () => {
    const html = "<p><a href=https://example.com>https://example.com</a></p>";
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(1);
    expect(result[0].url).toBe("https://example.com");
  });

  it("aタグに追加属性がある場合も正しく処理する", () => {
    const html =
      '<p><a href="https://example.com" target="_blank" rel="noopener">https://example.com</a></p>';
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(1);
    expect(result[0].url).toBe("https://example.com");
  });

  it("URLの前後に空白がある場合も正しく処理する", () => {
    const html = '<p><a href="https://example.com">  https://example.com  </a></p>';
    const result = extractBlogCardUrls(html);

    expect(result).toHaveLength(1);
    expect(result[0].url).toBe("https://example.com");
  });
});

describe("replaceBlogCardUrls", () => {
  it("検出したURLを指定した文字列で置換する", () => {
    const html = '<p><a href="https://example.com">https://example.com</a></p>';
    const blogCardUrls = extractBlogCardUrls(html);
    const result = replaceBlogCardUrls(html, blogCardUrls, (url) => `[BlogCard: ${url}]`);

    expect(result).toBe("<p>[BlogCard: https://example.com]</p>");
  });

  it("複数のURLを正しい順序で置換する", () => {
    const html = `
      <p><a href="https://first.com">https://first.com</a></p>
      <p><a href="https://second.com">https://second.com</a></p>
    `;
    const blogCardUrls = extractBlogCardUrls(html);
    const result = replaceBlogCardUrls(html, blogCardUrls, (url) => `[${url}]`);

    expect(result).toContain("[https://first.com]");
    expect(result).toContain("[https://second.com]");
  });

  it("置換内容のドル記号をそのまま出力する", () => {
    const html = '<p><a href="https://example.com">https://example.com</a></p>';
    const result = replaceBlogCardUrls(html, extractBlogCardUrls(html), () => "$& $' $` $$");

    expect(result).toBe("<p>$& $' $` $$</p>");
  });

  it("URLがない場合は元のHTMLをそのまま返す", () => {
    const html = "<p>普通のテキストです</p>";
    const blogCardUrls = extractBlogCardUrls(html);
    const result = replaceBlogCardUrls(html, blogCardUrls, (url) => `[${url}]`);

    expect(result).toBe(html);
  });
});

describe("Markdownからのブログカード生成", () => {
  it("クエリ付きURLを保持し、OGPのテキストを安全に表示する", () => {
    const url = "https://example.com/article?a=1&b=2";
    const title = '<img src=x onerror="alert(1)"> $&';
    const html = md.render(url);
    const urls = extractBlogCardUrls(html);

    expect(urls).toHaveLength(1);
    expect(urls[0].url).toBe(url);
    expect(urls[0].fullMatch).toContain("&amp;");

    const output = replaceBlogCardUrls(html, urls, (cardUrl) =>
      generateBlogCardHTML({ url: cardUrl, title, fallback: false })
    );
    const container = document.createElement("div");
    container.innerHTML = output;

    expect(container.querySelector("article a")?.getAttribute("href")).toBe(url);
    expect(container.querySelector("article")?.textContent).toContain(title);
    expect(container.querySelector("img, [onerror]")).toBeNull();
  });
});
