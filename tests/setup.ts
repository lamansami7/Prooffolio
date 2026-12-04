import { afterEach, expect, vi } from "vitest";

// jest-dom's matchers rely on a DOM globals being present. Component tests opt
// into jsdom with a `// @vitest-environment jsdom` docblock, so only register the
// matchers when a document actually exists.
if (typeof document !== "undefined") {
  await import("@testing-library/jest-dom/vitest");
  const { cleanup } = await import("@testing-library/react");
  afterEach(() => {
    cleanup();
  });
}

// Next.js navigation helpers throw outside a request context. Individual tests
// that exercise redirects override these mocks with vi.mocked assertions.
vi.mock("next/navigation", async () => {
  const actual = await vi.importActual<typeof import("next/navigation")>("next/navigation");
  return {
    ...actual,
    redirect: vi.fn((url: string) => {
      throw new Error(`NEXT_REDIRECT:${url}`);
    }),
    notFound: vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    }),
    revalidatePath: vi.fn(),
  };
});

expect.extend({});
