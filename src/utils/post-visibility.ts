import type { CollectionEntry } from "astro:content";

/**
 * 加密文章（单篇密码保护）的统一判定入口。
 *
 * 注意：不要在 content-utils.ts 的 getSortedPosts() 里过滤加密文章 ——
 * 它会原地改写 data.prevSlug/nextSlug，对共享缓存对象过滤后再排序会让 prev/next 错乱。
 * 需要「排除加密文章」时，在这里过滤。
 */
export function isEncryptedData(data: CollectionEntry<"posts">["data"]): boolean {
	// 两种模式都算加密文章：
	// 1) frontmatter 里填了 password → 构建期加密（Pages CMS 可直接用）
	// 2) encrypted: true → 用 scripts/lock-post.mjs 产出的密文 JSON
	return (data.password ?? "").trim() !== "" || data.encrypted === true;
}

export function isEncrypted(post: CollectionEntry<"posts">): boolean {
	return isEncryptedData(post.data);
}

/** 过滤掉加密文章（正文不可公开，不能进 RSS / 搜索索引 / 站点地图 / 字数统计） */
export function publicPosts(
	posts: CollectionEntry<"posts">[],
): CollectionEntry<"posts">[] {
	return posts.filter((post) => !isEncrypted(post));
}
