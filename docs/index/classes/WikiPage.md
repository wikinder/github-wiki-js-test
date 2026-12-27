[@wikinder/github-wiki](../../index.md) / [index](../index.md) / WikiPage

# Class: WikiPage

Defined in: [src/page.ts:30](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/page.ts#L30)

One page: its slug, file name, language, and what it holds.

## Properties

| Property                         | Modifier   | Type               | Defined in                                                                                |
| -------------------------------- | ---------- | ------------------ | ----------------------------------------------------------------------------------------- |
| <a id="language"></a> `language` | `readonly` | `string` \| `null` | [src/page.ts:33](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/page.ts#L33) |
| <a id="name"></a> `name`         | `readonly` | `string`           | [src/page.ts:32](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/page.ts#L32) |
| <a id="slug"></a> `slug`         | `readonly` | `string`           | [src/page.ts:31](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/page.ts#L31) |

## Methods

### getSource()

```ts
getSource(): string;
```

Defined in: [src/page.ts:50](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/page.ts#L50)

The raw GitHub Wiki Markdown, as the wiki holds it.

#### Returns

`string`

---

### isSpecial()

```ts
isSpecial(): boolean;
```

Defined in: [src/page.ts:45](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/page.ts#L45)

Whether this page is treated as a special page.

#### Returns

`boolean`

---

### toMarkdown()

```ts
toMarkdown(): string;
```

Defined in: [src/page.ts:55](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/page.ts#L55)

The GFM body, internal links routed for the page's language.

#### Returns

`string`

---

### toYamlMarkdown()

```ts
toYamlMarkdown(): string;
```

Defined in: [src/page.ts:64](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/page.ts#L64)

The YAML front matter and the GFM body. Unlike toMarkdown, this reads the
git history for the dates, and refuses a page that is not committed.

#### Returns

`string`

The page as the site reads documents.
