import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PostDetailPage } from "@/components/page/PostDetail/PostDetail";
import { BlogPostJsonLd } from "@/components/seo/BlogPostJsonLd";
import { ROUTE } from "@/constants/route";
import { SITE } from "@/constants/site";
import { md } from "@/libs/markdown-it";
import { getBySlug, getRelatedPosts } from "@/libs/microcms";
import { PostMapper } from "@/models/mapper/PostMapper";
import type { ApiPost, ApiTag } from "@/types/api/Post";
import type { PageProps } from "@/types/page";
import { renderBlogCards } from "@/utilities/blogCard";

export const dynamicParams = true;
export const revalidate = 3600; // 3600秒 = 1時間

export async function generateStaticParams() {
  return [];
}

// 関連記事のデータ取得
async function fetchRelatedPosts(tagId: ApiTag["id"], currentPostId: ApiPost["id"]) {
  const DISPLAY_COUNT = 6;

  const relatedPostDatas = await getRelatedPosts(tagId, DISPLAY_COUNT + 1); // HACK: 後続処理で除外する可能性があるため多めに取る
  // NOTE: 表示中の記事は関連記事に含めない
  const filteredRelatedPosts = relatedPostDatas.contents
    .filter((p) => p.id !== currentPostId)
    .slice(0, DISPLAY_COUNT);

  return PostMapper.list(filteredRelatedPosts);
}

const getPost = cache(async (slug: string) => {
  const {
    contents: [response],
  } = await getBySlug(slug);
  if (!response) {
    return;
  }

  const post = PostMapper.detail(response);
  return { post: { ...post, body: md.render(post.body) }, tagId: response.tags.at(0)?.id };
});

export const generateMetadata = async (props: PageProps<{ slug: string }>): Promise<Metadata> => {
  const params = await props.params;
  const { slug } = params;
  if (!slug) return {};

  const data = await getPost(slug);
  if (!data) return {};
  const { post } = data;

  const { title: postTitle, thumbnail, publishedAt, updatedAt, body } = post;

  const title = postTitle;
  // 記事の本文からdescriptionを生成（HTMLタグを除去し、最初の160文字を使用）
  const description =
    body
      .replace(/<[^>]*>/g, "") // HTMLタグを除去
      .replace(/\s+/g, " ") // 連続する空白を一つにまとめる
      .trim()
      .slice(0, 160) + (body.replace(/<[^>]*>/g, "").length > 160 ? "..." : "");
  const url = `${SITE.url}${ROUTE.postDetail(slug)}`;

  const image = thumbnail
    ? {
        url: thumbnail.url,
        width: thumbnail.width,
        height: thumbnail.height,
      }
    : {
        url: `${SITE.url}${ROUTE.ogImage}?${new URLSearchParams({
          title,
        }).toString()}`,
        width: 450,
        height: 279,
      };

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      url,
      description,
      images: [image],
      type: "article",
      publishedTime: publishedAt,
      modifiedTime: updatedAt,
    },
  };
};

export default async function Page(props: PageProps<{ slug: string }>) {
  const params = await props.params;
  const data = await getPost(params.slug);
  if (!data) {
    notFound();
  }

  const { post, tagId } = data;
  const [relatedPosts, body] = await Promise.all([
    tagId ? fetchRelatedPosts(tagId, post.id) : [],
    renderBlogCards(post.body),
  ]);
  const displayPost = { ...post, body };

  return (
    <>
      <BlogPostJsonLd post={displayPost} slug={params.slug} />
      <PostDetailPage post={displayPost} relatedPosts={relatedPosts} />
    </>
  );
}
