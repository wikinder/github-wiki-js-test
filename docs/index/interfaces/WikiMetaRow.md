[@wikinder/github-wiki](../../index.md) / [index](../index.md) / WikiMetaRow

# Interface: WikiMetaRow

Defined in: [src/meta/row.ts:17](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L17)

One row of META.md: a page or old name, with author, dates, language and redirect target.

## Properties

| Property                                          | Type               | Description                                                                      | Defined in                                                                                        |
| ------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| <a id="property-author"></a> `author`             | `string`           | The author, curated or from git.                                                 | [src/meta/row.ts:25](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L25) |
| <a id="property-creationdate"></a> `creationDate` | `string`           | ISO creation date.                                                               | [src/meta/row.ts:28](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L28) |
| <a id="property-label"></a> `label`               | `string`           | The page's label: an editor's word, or empty. Only unlisted and unpublished act. | [src/meta/row.ts:40](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L40) |
| <a id="property-language"></a> `language`         | `string`           | The language the page had under this name.                                       | [src/meta/row.ts:34](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L34) |
| <a id="property-modifieddate"></a> `modifiedDate` | `string`           | ISO last-modification date.                                                      | [src/meta/row.ts:31](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L31) |
| <a id="property-redirectto"></a> `redirectTo`     | `string` \| `null` | The current title this old name redirects to, or null.                           | [src/meta/row.ts:37](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L37) |
| <a id="property-slug"></a> `slug`                 | `string`           | The row's page name, as a slug.                                                  | [src/meta/row.ts:19](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L19) |
| <a id="property-title"></a> `title`               | `string`           | The title, as a human wrote it.                                                  | [src/meta/row.ts:22](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/meta/row.ts#L22) |
