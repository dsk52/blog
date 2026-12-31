import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostDetailPage } from "@/components/page/PostDetail/PostDetail";
import { md } from "@/libs/markdown-it";
import { getByContentIdAndDraftKey } from "@/libs/microcms";
import { PostMapper } from "@/models/mapper/PostMapper";
import type { ApiPost } from "@/types/api/Post";
import type { PageProps } from "@/types/page";
import { renderBlogCards } from "@/utilities/blogCard";

export const dynamic = "force-dynamic";

const NO_INDEX = {
  index: false,
  follow: false,
} as const;

const getDraftKey = (searchParams?: Record<string, string | string[] | undefined>) => {
  const draftKey = searchParams?.draftKey;
  if (typeof draftKey === "string") {
    return draftKey;
  }
  if (Array.isArray(draftKey)) {
    return draftKey[0];
  }

  return undefined;
};

const fetchPreviewPost = async (contentId: string, draftKey: string) => {
  let postResponse: ApiPost;
  try {
    postResponse = await getByContentIdAndDraftKey(contentId, draftKey);
  } catch {
    return undefined;
  }

  const post = PostMapper.detail(postResponse);
  return { ...post, body: await renderBlogCards(md.render(post.body)) };
};

export const metadata: Metadata = {
  title: "プレビュー画面",
  description: "記事プレビュー画面です。",
  robots: NO_INDEX,
};

export default async function Page(props: PageProps<{ contentId: string }>) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const draftKey = getDraftKey(searchParams);
  if (!draftKey) {
    notFound();
  }

  const post = await fetchPreviewPost(params.contentId, draftKey);
  if (!post) {
    notFound();
  }

  return <PostDetailPage post={post} relatedPosts={[]} />;
}
