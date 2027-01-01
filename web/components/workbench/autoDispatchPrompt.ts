/**
 * 「自动分工」：把新建任务弹窗里的第一句话包成一段给 leader（主会话）的指令。
 * leader 是一个普通 CLI 会话，靠已有的 ccpanes MCP 的 dispatch_task 把子任务派给其它 CLI，
 * 所以这里只生成文本，不新增后端能力。
 */
import type { CliToolInfo } from "@/types";

export type AutoDispatchTool = Pick<CliToolInfo, "id" | "displayName">;

export interface AutoDispatchInput {
  /** 用户在弹窗里写的第一句话（要分工的整体需求）。 */
  goal: string;
  /** 子任务在哪个项目目录里做，原样写进指令，leader 派工时要带上。 */
  projectPath: string;
  /** 本机已安装、可以接活的 CLI。 */
  tools: readonly AutoDispatchTool[];
}

/** 去重并丢掉无效项，保留第一次出现的顺序。 */
export function dispatchableTools(tools: readonly AutoDispatchTool[]): AutoDispatchTool[] {
  const seen = new Set<string>();
  const out: AutoDispatchTool[] = [];
  for (const tool of tools) {
    const id = tool.id.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, displayName: tool.displayName.trim() || id });
  }
  return out;
}

/**
 * 生成 leader 的指令。没有需求或没有可用 CLI 时返回 null，调用方退回普通的第一句话。
 */
export function buildAutoDispatchPrompt(input: AutoDispatchInput): string | null {
  const goal = input.goal.trim();
  const tools = dispatchableTools(input.tools);
  if (!goal || tools.length === 0) return null;

  const toolLines = tools.map((tool) => `- cliTool "${tool.id}" (${tool.displayName})`).join("\n");

  return [
    "Bạn là leader điều phối. Nhiệm vụ: chia yêu cầu dưới đây thành các việc nhỏ và giao cho các AI khác làm.",
    "Không tự làm toàn bộ. Worker không thấy yêu cầu gốc, nên mọi thông tin cần thiết phải nằm trong prompt bạn giao.",
    "",
    "# Yêu cầu",
    goal,
    "",
    "# Thư mục dự án",
    input.projectPath,
    "",
    "# AI có thể giao việc",
    toolLines,
    "",
    "# Cách làm",
    "1. Lập danh sách việc ngắn gọn. Dùng ít việc nhất có thể; yêu cầu đơn giản thì chỉ cần một việc. Tối đa 6 việc.",
    "2. Mỗi việc, gọi tool MCP `dispatch_task` với:",
    `   - projectPath: "${input.projectPath}"`,
    "   - cliTool: chọn một id trong danh sách trên, theo thế mạnh của từng AI",
    "   - prompt: nêu đủ mục tiêu, tên file cụ thể và tiêu chí hoàn thành",
    "   - parentBindingId: binding của bạn nếu bạn có; không có thì bỏ qua",
    "3. Các việc độc lập thì giao cùng lúc. Việc phụ thuộc thì chờ kết quả việc trước rồi mới giao.",
    "4. Sau khi giao việc, kết thúc lượt này và chờ [worker-report] / [worker-alert]. Không lặp lại kiểm tra trong khi chờ.",
    "5. Khi có kết quả, đọc kỹ và đối chiếu với yêu cầu. Nếu chưa đạt thì giao lại hoặc yêu cầu sửa.",
    "6. Cuối cùng tổng hợp cho người dùng: đã làm gì, file nào, AI nào làm phần nào, và phần nào chưa kiểm tra được.",
    "",
    "Không hỏi lại người dùng trừ khi bị chặn thật sự.",
  ].join("\n");
}
