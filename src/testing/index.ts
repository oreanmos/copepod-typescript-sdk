// `@oreanmos/copepod-sdk/testing`: an in-process Copepod for tests and local development.
export { FakeCopepod, type FakeCopepodOptions, type FakeCollectionDefinition, type FakeField } from './fake-copepod.js';
export { FakeContent, type FakeContentCaller, type FakeContentEntry, type FakeContentField, type FakeContentMedia, type FakeContentMember, type FakeContentRole, type FakeContentType } from './fake-content.js';
export { FakeFilterError, FakeIdent, parseFakeFilter, matchesFakeFilter, fakeComparisons, type FakeNode, type FakeValue } from './fake-filter.js';
export { FakeContentPeople } from './fake-content-people.js';
