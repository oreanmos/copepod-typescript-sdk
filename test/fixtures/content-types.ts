// The content types a website would keep next to its pages.
import { defineContentType, image, markdown, select, slug, text } from '../../src/content/index.js';

export const blog = defineContentType('blog', {
  label: 'Blog posts',
  path: '/blog/{slug}',
  public: true,
  fields: {
    title: text({ required: true, max: 120 }),
    slug: slug({ required: true, from: 'title' }),
    summary: text({ max: 200 }),
    body: markdown(),
    cover: image(),
    topics: select({ values: ['Infrastructure', 'Reliability', 'Design', 'Company news'], many: true, max: 5 }),
  },
});

export default [blog];
