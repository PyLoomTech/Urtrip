import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// Mock next/image cleanly for jsdom component tests without altering runtime behavior
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const {
      src,
      alt,
      fill: _fill,
      priority: _priority,
      sizes: _sizes,
      ...rest
    } = props;
    void _fill;
    void _priority;
    void _sizes;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const React = require("react");
    return React.createElement("img", { src, alt, ...rest });
  },
}));
