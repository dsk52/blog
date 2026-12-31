import type { TagListItem } from "@/libs/microcms";
import type { IPostItem } from "@/types/domain/Post";

export type TagListPageProp = {
  tag: TagListItem;
  posts: IPostItem[];
  maxPage: number;
  pageNum: number;
};
