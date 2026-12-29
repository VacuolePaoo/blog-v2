import { create, type Orama } from '@orama/orama';
import { createTokenizer } from '@orama/tokenizers/mandarin';

export const searchSchema = {
  id: 'string',
  title: 'string',
  url: 'string',
  description: 'string',
  category: 'string',
  tags: 'string',
  body: 'string',
} as const;

export type SearchIndexDb = Orama<typeof searchSchema>;

/** 构建端与客户端共用同一份分词配置，保证 save/load 后的索引一致。 */
export function createSearchIndex(): SearchIndexDb {
  return create({
    schema: searchSchema,
    components: {
      tokenizer: createTokenizer(),
    },
  });
}
