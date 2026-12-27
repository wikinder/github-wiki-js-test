[@wikinder/github-wiki](../../index.md) / [schema](../index.md) / specialSchema

# Variable: specialSchema

```ts
const specialSchema: ZodObject<
  {
    label: ZodOptional<ZodString>;
    language: ZodOptional<ZodString>;
    slug: ZodString;
    title: ZodString;
    type: ZodLiteral<"special">;
  },
  $strict
>;
```

Defined in: [src/schema.ts:78](https://github.com/yuuki7/github-wiki-js-test/blob/main/src/schema.ts#L78)

The front matter of one special page.
