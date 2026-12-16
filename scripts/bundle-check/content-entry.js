// What a browser page that only uses content types may import.
import { contentSite, defineContentType, slug, text } from '../../dist/content/index.js';
export const blog = defineContentType('blog', { label: 'Blog', path: '/blog/{slug}', fields: { title: text(), slug: slug() } });
export const site = (scoped) => contentSite(scoped).delivery(blog);
