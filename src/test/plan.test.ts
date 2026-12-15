import { describe, expect, it } from "vitest";
import { canUseAi, monthlyLimit } from "@/lib/plan";

describe("AIコメントの月間上限", () => {
  it("無料は月5回まで", () => {
    expect(monthlyLimit(null)).toBe(5);
    expect(canUseAi(4, null)).toBe(true);
    expect(canUseAi(5, "inactive")).toBe(false);
  });
  it("有料は月100回まで", () => {
    expect(monthlyLimit("active")).toBe(100);
    expect(canUseAi(99, "active")).toBe(true);
    expect(canUseAi(100, "active")).toBe(false);
  });
});
