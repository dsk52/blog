import type { ApiCategory, ApiPost, ApiPostItem } from "@/types/api/Post";
import type { ICategory, IPost, IPostItem, ITag } from "@/types/domain/Post";

export class PostMapper {
  public static category(category?: ApiCategory): ICategory {
    if (!category) {
      return {
        name: "",
        slug: "",
      };
    }

    return {
      name: category.name || "",
      slug: category.slug || "",
    };
  }

  public static tags(tags: ApiPostItem["tags"]): ITag[] {
    if (!tags) {
      return [];
    }

    return tags.map((tag) => {
      return {
        name: tag.name || "",
        slug: tag.slug || "",
      };
    });
  }

  public static detail(post: ApiPost): IPost {
    const category = PostMapper.category(post?.category);
    const tags = PostMapper.tags(post?.tags);

    return {
      id: post.id,
      title: post.title,
      body: post.body,
      slug: post.slug,
      category,
      tags,
      thumbnail: post.thumbnail || null,
      updatedAt: post.updatedAt,
      publishedAt: post.publishedAt || "",
    };
  }

  public static list(posts: ApiPostItem[]): IPostItem[] {
    return posts.map((post) => {
      const tags = PostMapper.tags(post?.tags);

      return {
        title: post.title,
        slug: post.slug,
        tags: tags,
        publishedAt: post.publishedAt || "",
      };
    });
  }
}
