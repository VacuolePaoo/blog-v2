import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Post } from './posts';

/** 直接读取文章源文件，保留原始 frontmatter 与正文。 */
export async function readRawPostMarkdown(post: Post): Promise<string> {
  if (!post.filePath) {
    throw new Error(`Missing source path for post: ${post.id}`);
  }
  return readFile(resolve(post.filePath), 'utf8');
}
