import { notFound } from "next/navigation";
import { cache } from "react";

import { TagListPage } from "@/components/page/TagList/TagList";
import { calcMaxPage, calcOffset, parsePageNum } from "@/components/ui/Pager/util";
import { ROUTE } from "@/constants/route";
import { SITE } from "@/constants/site";
import { getTagBySlug, getTagPosts, POST_PER_PAGE } from "@/libs/microcms";
import { PostMapper } from "@/models/mapper/PostMapper";

type PageParams = {
  params: Promise<{
    slug: string;
    offset: string;
  }>;
};

export const dynamic = "force-dynamic";

const fetchData = cache(async (slug: string, pageParam: string) => {
  const pageNum = parsePageNum(pageParam, POST_PER_PAGE);
  if (!slug || !pageNum) {
    return;
  }

  const {
    contents: [tag],
  } = await getTagBySlug(slug);
  if (!tag) {
    return;
  }

  const offset = calcOffset(pageNum, POST_PER_PAGE);
  const { contents, totalCount } = await getTagPosts(tag.id, offset);
  const maxPage = Math.max(calcMaxPage(totalCount, POST_PER_PAGE), 1);
  if (pageNum > maxPage) {
    return;
  }

  return { tag, posts: PostMapper.list(contents), maxPage, pageNum };
});

export const dynamicParams = true;

export const generateMetadata = async (props: PageParams) => {
  const { slug: tagSlug, offset } = await props.params;
  const res = await fetchData(tagSlug, offset);
  if (!res) {
    return {};
  }

  const { name, slug } = res.tag;

  const title = `${name}タグの記事一覧`;
  const description = `${name}タグに関連する記事の一覧です`;
  const url = `${SITE.url}${ROUTE.postTagList(slug, 1)}`;

  return {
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
};

export default async function Page(props: PageParams) {
  const { slug, offset } = await props.params;
  const data = await fetchData(slug, offset);
  if (!data) {
    notFound();
  }

  return TagListPage(data);
}
