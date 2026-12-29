import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PostListPage } from "@/components/page/PostList/PostList";
import { calcMaxPage, calcOffset, parsePageNum } from "@/components/ui/Pager/util";
import { ROUTE } from "@/constants/route";
import { SITE } from "@/constants/site";
import { getAllPost, POST_PER_PAGE } from "@/libs/microcms";
import { PostMapper } from "@/models/mapper/PostMapper";

const title = "記事一覧";
const description = "今までに書いた記事の一覧ページです";
const url = `${SITE.url}${ROUTE.postList(1)}`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    url,
    type: "website",
  },
  alternates: {
    canonical: url,
  },
};

const fetchData = async (pageOffset: string) => {
  const pageNum = parsePageNum(pageOffset, POST_PER_PAGE);
  if (!pageNum) {
    notFound();
  }
  const offset = calcOffset(pageNum, POST_PER_PAGE);

  const response = await getAllPost(POST_PER_PAGE, offset);
  const maxPage = Math.max(calcMaxPage(response.totalCount, POST_PER_PAGE), 1);
  if (pageNum > maxPage) {
    notFound();
  }

  const posts = PostMapper.list(response.contents);

  return {
    posts,
    maxPage,
    pageNum,
  };
};

export default async function Page({ params }: { params: Promise<{ offset: string }> }) {
  const offset = (await params).offset;

  const props = await fetchData(offset);

  return PostListPage(props);
}
