[@wikinder/github-wiki](../../index.md) / [schema](../index.md) / redirectSchema

# Variable: redirectSchema

```ts
const redirectSchema: ZodObject<{
  label: ZodOptional<ZodString>;
  language: ZodString;
  slug: ZodString;
  target_slug: ZodString;
  title: ZodString;
  type: ZodLiteral<"redirect">;
}, $strict>;
```

Defined in: [lib/schema.ts:63](https://github.com/yuuki7/github-wiki-js-test/blob/main/lib/schema.ts#L63)

The front matter of one redirect.
