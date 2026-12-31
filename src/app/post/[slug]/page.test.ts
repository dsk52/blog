import { beforeEach, describe, expect, it, vi } from "vitest";

import { getBySlug } from "@/libs/microcms";
import Page from "./page";

vi.mock("@/libs/microcms", () => ({
  getBySlug: vi.fn(),
  getRelatedPosts: vi.fn(),
}));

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
      contents: [
        {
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
        },
      ],
      totalCount: 1,
      offset: 0,
      limit: 10,
    });

    await expect(Page(params("example"))).resolves.not.toBeNull();
  });
});
