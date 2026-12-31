import { beforeEach, describe, expect, it, vi } from "vitest";

import { getBySlug, getRelatedPosts } from "@/libs/microcms";
import { renderBlogCards } from "@/utilities/blogCard";
import Page, { generateMetadata } from "./page";

vi.mock("@/libs/microcms", () => ({
  getBySlug: vi.fn(),
  getRelatedPosts: vi.fn(),
}));

vi.mock("@/utilities/blogCard", () => ({
  renderBlogCards: vi.fn(async (html: string) => html),
}));

const article = {
  id: "post-1",
  title: "記事",
  slug: "example",
  body: "本文",
  tags: [],
  category: {
    id: "category-1",
    name: "カテゴリ",
    slug: "category",
    createdAt: "",
    updatedAt: "",
  },
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  publishedAt: "2026-01-01T00:00:00Z",
};

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

describe("記事詳細ページ", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("記事が存在しない場合は notFound を返す", async () => {
    vi.mocked(getBySlug).mockResolvedValue({ contents: [], totalCount: 0, offset: 0, limit: 10 });

    await expect(Page(params("missing"))).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
  });

  it("microCMS の取得エラーを 404 として扱わない", async () => {
    const error = new Error("microCMS unavailable");
    vi.mocked(getBySlug).mockRejectedValue(error);

    await expect(Page(params("example"))).rejects.toBe(error);
  });

  it("記事が存在する場合は詳細ページを返す", async () => {
    vi.mocked(getBySlug).mockResolvedValue({
      contents: [article],
      totalCount: 1,
      offset: 0,
      limit: 10,
    });

    await expect(Page(params("example"))).resolves.not.toBeNull();
  });

  it("メタデータを関連記事とブログカードの取得なしで生成する", async () => {
    vi.mocked(getBySlug).mockResolvedValue({
      contents: [{ ...article, tags: [{ ...article.category }] }],
      totalCount: 1,
      offset: 0,
      limit: 10,
    });

    await expect(generateMetadata(params("example"))).resolves.toMatchObject({
      title: "記事",
      description: "本文",
    });
    expect(getRelatedPosts).not.toHaveBeenCalled();
    expect(renderBlogCards).not.toHaveBeenCalled();
  });

  it("関連記事の取得中にブログカード処理を始める", async () => {
    const tag = { ...article.category, id: "tag-1" };
    vi.mocked(getBySlug).mockResolvedValue({
      contents: [{ ...article, tags: [tag] }],
      totalCount: 1,
      offset: 0,
      limit: 10,
    });
    const related = Promise.withResolvers<Awaited<ReturnType<typeof getRelatedPosts>>>();
    vi.mocked(getRelatedPosts).mockReturnValue(related.promise);

    const page = Page(params("example"));
    try {
      await vi.waitFor(() => expect(renderBlogCards).toHaveBeenCalledWith("<p>本文</p>\n"));
      expect(getRelatedPosts).toHaveBeenCalledWith(tag.id, 7);
    } finally {
      related.resolve({ contents: [], totalCount: 0, offset: 0, limit: 7 });
      await page;
    }
  });
});
