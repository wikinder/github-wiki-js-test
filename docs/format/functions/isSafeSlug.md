[@wikinder/github-wiki](../../index.md) / [format](../index.md) / isSafeSlug

# Function: isSafeSlug()

```ts
function isSafeSlug(slug): boolean;
```

Defined in: [lib/slugs.ts:32](https://github.com/yuuki7/github-wiki-js-test/blob/main/lib/slugs.ts#L32)

Whether a slug is usable as one path segment.

## Parameters

| Parameter | Type     | Description |
| --------- | -------- | ----------- |
| `slug`    | `string` | The slug.   |

## Returns

`boolean`

False for separators, parent references, hidden or empty names, and over-long ones.
