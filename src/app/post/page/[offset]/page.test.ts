import { beforeEach, describe, expect, it, vi } from "vitest";

import { PostListPage } from "@/components/page/PostList/PostList";
import { getAllPost } from "@/libs/microcms";
import Page from "./page";

vi.mock("@/libs/microcms", () => ({
  getAllPost: vi.fn(),
  POST_PER_PAGE: 12,
}));

vi.mock("@/components/page/PostList/PostList", () => ({
  PostListPage: vi.fn(() => null),
}));

const params = (offset: string) => ({ params: Promise.resolve({ offset }) });

describe("記事一覧ページ", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it.each(["0", "-1", "1abc", "1.5", "01", "9007199254740992"])(
    "不正なページ番号 %s は API を呼ばずに notFound を返す",
    async (page) => {
      await expect(Page(params(page))).rejects.toMatchObject({
        digest: "NEXT_HTTP_ERROR_FALLBACK;404",
      });
      expect(getAllPost).not.toHaveBeenCalled();
    }
  );

  it("最大ページを超える場合は notFound を返す", async () => {
    vi.mocked(getAllPost).mockResolvedValue({
      contents: [],
      totalCount: 13,
      offset: 24,
      limit: 12,
    });

    await expect(Page(params("3"))).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
  });

  it("有効なページ番号に対応する記事一覧を表示する", async () => {
    vi.mocked(getAllPost).mockResolvedValue({
      contents: [],
      totalCount: 13,
      offset: 12,
      limit: 12,
    });

    await Page(params("2"));

    expect(getAllPost).toHaveBeenCalledWith(12, 12);
    expect(PostListPage).toHaveBeenCalledWith({ posts: [], maxPage: 2, pageNum: 2 });
  });

  it("記事が0件でも1ページ目を表示する", async () => {
    vi.mocked(getAllPost).mockResolvedValue({ contents: [], totalCount: 0, offset: 0, limit: 12 });

    await Page(params("1"));

    expect(PostListPage).toHaveBeenCalledWith({ posts: [], maxPage: 1, pageNum: 1 });
  });

  it("microCMS の取得エラーを 404 として扱わない", async () => {
    const error = new Error("microCMS unavailable");
    vi.mocked(getAllPost).mockRejectedValue(error);

    await expect(Page(params("1"))).rejects.toBe(error);
  });
});
