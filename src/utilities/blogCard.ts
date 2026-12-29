import { md } from "@/libs/markdown-it";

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
