import { describe, expect, it } from "vitest";
import { buildAutoDispatchPrompt, dispatchableTools } from "./autoDispatchPrompt";

const tools = [
  { id: "claude", displayName: "Claude" },
  { id: "codex", displayName: "Codex" },
];
const base = { projectPath: "/work/app", tools };

describe("buildAutoDispatchPrompt", () => {
  it("带上需求、项目目录和每个可用 CLI", () => {
    const text = buildAutoDispatchPrompt({ ...base, goal: "làm trang giới thiệu" });
    expect(text).not.toBeNull();
    expect(text).toContain("làm trang giới thiệu");
    expect(text).toContain('projectPath: "/work/app"');
    expect(text).toContain('cliTool "claude" (Claude)');
    expect(text).toContain('cliTool "codex" (Codex)');
  });

  it("yêu cầu leader dùng dispatch_task và chờ worker-report", () => {
    const text = buildAutoDispatchPrompt({ ...base, goal: "x" }) ?? "";
    expect(text).toContain("dispatch_task");
    expect(text).toContain("[worker-report]");
  });

  it("cắt khoảng trắng đầu cuối của yêu cầu", () => {
    const text = buildAutoDispatchPrompt({ ...base, goal: "   việc A   " }) ?? "";
    expect(text).toContain("\n# Yêu cầu\nviệc A\n");
  });

  it("trả về null khi không có yêu cầu", () => {
    expect(buildAutoDispatchPrompt({ ...base, goal: "   " })).toBeNull();
  });

  it("trả về null khi không có CLI nào để giao việc", () => {
    expect(buildAutoDispatchPrompt({ goal: "việc", projectPath: "/p", tools: [] })).toBeNull();
  });
});

describe("dispatchableTools", () => {
  it("bỏ id trống và id trùng, giữ thứ tự đầu tiên", () => {
    expect(
      dispatchableTools([
        { id: "codex", displayName: "Codex" },
        { id: " ", displayName: "Trống" },
        { id: "claude", displayName: "Claude" },
        { id: "codex", displayName: "Codex 2" },
      ]),
    ).toEqual([
      { id: "codex", displayName: "Codex" },
      { id: "claude", displayName: "Claude" },
    ]);
  });

  it("dùng id làm tên hiển thị khi thiếu tên", () => {
    expect(dispatchableTools([{ id: "gemini", displayName: "  " }])).toEqual([{ id: "gemini", displayName: "gemini" }]);
  });
});
