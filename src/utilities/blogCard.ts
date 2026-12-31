import { md } from "@/libs/markdown-it";
import { generateBlogCardHTML } from "./blogCardHtml";
import { fetchMultipleOGP } from "./ogp";

export interface BlogCardUrl {
  url: string;
  fullMatch: string;
}

/**
 * レンダリング済みHTMLからブログカード対象のURLを抽出
 * aタグでhref属性とリンクテキストが同じURLの場合のみ対象とする
 */
export function extractBlogCardUrls(html: string): BlogCardUrl[] {
  // aタグでhref属性とテキストが同じURLパターンをマッチ
  const linkRegex = /<a\s+href=["']?(https?:\/\/[^"'\s>]+)["']?[^>]*>\s*\1\s*<\/a>/gi;

  return Array.from(html.matchAll(linkRegex), ([fullMatch, url]) => ({
    url: md.utils.unescapeAll(url),
    fullMatch,
  }));
}

/**
 * HTMLからブログカード対象URLを置換する
 * 後でブログカードコンポーネントの実装時に使用
 */
export function replaceBlogCardUrls(
  html: string,
  blogCardUrls: BlogCardUrl[],
  replacer: (url: string) => string
): string {
  return blogCardUrls.reduce(
    (result, { url, fullMatch }) => result.replace(fullMatch, () => replacer(url)),
    html
  );
}

export async function renderBlogCards(html: string): Promise<string> {
  const blogCardUrls = extractBlogCardUrls(html);
  if (blogCardUrls.length > 0) {
    try {
      const urls = blogCardUrls.map((item) => item.url);
      const ogpDataList = await fetchMultipleOGP(urls);

      return replaceBlogCardUrls(html, blogCardUrls, (url) => {
        const ogpData = ogpDataList.find((data) => data.url === url);
        return ogpData
          ? generateBlogCardHTML(ogpData)
          : generateBlogCardHTML({ url, title: url, fallback: true });
      });
    } catch (error) {
      console.warn("ブログカード処理でエラーが発生しました:", error);
    }
  }

  return html;
}
