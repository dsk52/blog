import { beforeEach, describe, expect, it, vi } from "vitest";

import { TagListPage } from "@/components/page/TagList/TagList";
import { getTagBySlug, getTagPosts } from "@/libs/microcms";
import Page, { generateMetadata } from "./page";

vi.mock("@/libs/microcms", () => ({
  getTagBySlug: vi.fn(),
  getTagPosts: vi.fn(),
  POST_PER_PAGE: 12,
}));

vi.mock("@/components/page/TagList/TagList", () => ({
  TagListPage: vi.fn(() => null),
}));

const tag = { id: "tag-1", slug: "next", name: "Next.js" };
const params = (offset: string) => ({ params: Promise.resolve({ slug: tag.slug, offset }) });
const notFound = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

describe("タグ別記事一覧ページ", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getTagBySlug).mockResolvedValue({
      contents: [tag],
      totalCount: 1,
      offset: 0,
      limit: 10,
    });
  });

  it("不正なページ番号ではタグを取得しない", async () => {
    await expect(Page(params("0"))).rejects.toMatchObject(notFound);
    expect(getTagBySlug).not.toHaveBeenCalled();
  });

  it("タグが存在しなければ記事を取得しない", async () => {
    vi.mocked(getTagBySlug).mockResolvedValue({
      contents: [],
      totalCount: 0,
      offset: 0,
      limit: 10,
    });

    await expect(Page(params("1"))).rejects.toMatchObject(notFound);
    expect(getTagPosts).not.toHaveBeenCalled();
  });

  it("表示分の取得1回で記事一覧と最大ページを決定する", async () => {
    const post = { title: "記事", slug: "post", publishedAt: "2026-01-01", tags: [] };
    vi.mocked(getTagPosts).mockResolvedValue({
      contents: [post],
      totalCount: 13,
      offset: 12,
      limit: 12,
    });

    await Page(params("2"));

    expect(getTagPosts).toHaveBeenCalledExactlyOnceWith(tag.id, 12);
    expect(TagListPage).toHaveBeenCalledWith({ tag, posts: [post], maxPage: 2, pageNum: 2 });
  });

  it("範囲外はページを404にし、メタデータを空にする", async () => {
    vi.mocked(getTagPosts).mockResolvedValue({
      contents: [],
      totalCount: 1,
      offset: 12,
      limit: 12,
    });

    await expect(Page(params("2"))).rejects.toMatchObject(notFound);
    await expect(generateMetadata(params("2"))).resolves.toEqual({});
  });

  it("記事が0件でも1ページ目を表示する", async () => {
    vi.mocked(getTagPosts).mockResolvedValue({ contents: [], totalCount: 0, offset: 0, limit: 12 });

    await Page(params("1"));

    expect(TagListPage).toHaveBeenCalledWith({ tag, posts: [], maxPage: 1, pageNum: 1 });
  });
});
