// One builder per field kind of the content reference §4. A builder returns its
// options as given, plus the wire `kind`; `const` type parameters keep the
// literal types the data types are inferred from.

export interface CommonOptions {
  label?: string;
  help?: string;
  required?: boolean;
}

export interface LengthOptions extends CommonOptions {
  min?: number;
  max?: number;
}
export interface TextOptions extends LengthOptions {
  /** A Rust regex the value must match. */
  pattern?: string;
}
export interface MarkdownOptions extends CommonOptions {
  max?: number;
}
export interface SlugOptions extends CommonOptions {
  /** The text field the editor suggests a slug from. */
  from?: string;
}
export interface NumberOptions extends CommonOptions {
  min?: number;
  max?: number;
  integer?: boolean;
}
export interface DateOptions extends CommonOptions {
  /** `YYYY-MM-DD`. */
  min?: string;
  max?: string;
}
export interface SelectOptions extends CommonOptions {
  values: readonly string[];
  many?: boolean;
  max?: number;
}
export interface UrlOptions extends CommonOptions {
  /** Also accept a path starting with `/`. */
  allowRelative?: boolean;
}
export interface ImageOptions extends CommonOptions {
  /** In pixels. */
  minWidth?: number;
}
export interface FileOptions extends CommonOptions {
  /** Allowed media types. */
  mime?: readonly string[];
}
export interface RelationOptions extends CommonOptions {
  /** The target type's name. */
  to: string;
  many?: boolean;
  max?: number;
}
export interface ListOptions extends CommonOptions {
  of: FieldSpec;
  min?: number;
  max?: number;
}
export interface ObjectOptions extends CommonOptions {
  fields: Record<string, FieldSpec>;
}
export interface BlockSpec {
  label: string;
  fields: Record<string, FieldSpec>;
}
export interface BlocksOptions extends CommonOptions {
  blocks: Record<string, BlockSpec>;
  min?: number;
  max?: number;
}

export interface TextField extends TextOptions { kind: 'text' }
export interface LongTextField extends LengthOptions { kind: 'long_text' }
export interface MarkdownField extends MarkdownOptions { kind: 'markdown' }
export interface SlugField extends SlugOptions { kind: 'slug' }
export interface NumberField extends NumberOptions { kind: 'number' }
export interface BooleanField extends CommonOptions { kind: 'boolean' }
export interface DateField extends DateOptions { kind: 'date' }
export interface DatetimeField extends CommonOptions { kind: 'datetime' }
export interface SelectField extends SelectOptions { kind: 'select' }
export interface UrlField extends UrlOptions { kind: 'url' }
export interface EmailField extends CommonOptions { kind: 'email' }
export interface ColorField extends CommonOptions { kind: 'color' }
export interface ImageField extends ImageOptions { kind: 'image' }
export interface FileField extends FileOptions { kind: 'file' }
export interface RelationField extends RelationOptions { kind: 'relation' }
export interface ListField extends ListOptions { kind: 'list' }
export interface ObjectField extends ObjectOptions { kind: 'object' }
export interface BlocksField extends BlocksOptions { kind: 'blocks' }

export type FieldSpec =
  | TextField | LongTextField | MarkdownField | SlugField | NumberField | BooleanField | DateField | DatetimeField
  | SelectField | UrlField | EmailField | ColorField | ImageField | FileField | RelationField | ListField
  | ObjectField | BlocksField;

/** A builder whose options are all optional. The overloads keep `text()` from
 * inferring options from the place it is used in. */
function optional<K extends FieldSpec['kind'], Options extends CommonOptions>(kind: K) {
  function build(): { kind: K };
  function build<const O extends Options>(options: O): { kind: K } & O;
  function build(options?: Options) {
    return { kind, ...options };
  }
  return build;
}

export const text = optional<'text', TextOptions>('text');
export const longText = optional<'long_text', LengthOptions>('long_text');
export const markdown = optional<'markdown', MarkdownOptions>('markdown');
export const slug = optional<'slug', SlugOptions>('slug');
export const number = optional<'number', NumberOptions>('number');
export const boolean = optional<'boolean', CommonOptions>('boolean');
export const date = optional<'date', DateOptions>('date');
export const datetime = optional<'datetime', CommonOptions>('datetime');
export const url = optional<'url', UrlOptions>('url');
export const email = optional<'email', CommonOptions>('email');
export const color = optional<'color', CommonOptions>('color');
export const image = optional<'image', ImageOptions>('image');
export const file = optional<'file', FileOptions>('file');

export const select = <const O extends SelectOptions>(options: O) => ({ kind: 'select' as const, ...options });
export const relation = <const O extends RelationOptions>(options: O) => ({ kind: 'relation' as const, ...options });
export const list = <const O extends ListOptions>(options: O) => ({ kind: 'list' as const, ...options });
export const object = <const O extends ObjectOptions>(options: O) => ({ kind: 'object' as const, ...options });
export const blocks = <const O extends BlocksOptions>(options: O) => ({ kind: 'blocks' as const, ...options });
