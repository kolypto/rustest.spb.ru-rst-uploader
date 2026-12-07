// Minimal typings for the `browser` global. WebExtension types would need a package.
declare const browser: {
  permissions: { getAll(): Promise<{ origins?: string[] }> };
  runtime: { getURL(path: string): string };
};
