# DSH Session Usage · 会话用量

[English](README.md) | 简体中文

一个轻量的 DeepSeek Harness（DSH）本地插件：显示当前对话及其派生出的所有子代理的 Token 用量，并按服务商和模型汇总。

<img src="docs/session-usage.png" width="536" alt="会话用量面板：总计 1.4M tokens，主代理 880K，子代理 520K，以及各模型的输入、输出、合计和占比。" />

*示例图使用虚构数据。两行 `nova-flash` 分别标有 `north` 和 `west`，因为它们来自不同服务商。*

## 功能

- **一个安静的读数。** 在输入框下方替换原生用量入口，显示整个会话树的 Token 总量。
- **点击查看明细。** 紧凑浮层展示主代理与子代理用量，以及每个模型的输入、输出、合计和占比。
- **包含子代理。** 递归汇总当前会话树中的所有本地子代理。
- **区分服务商。** 底层按“服务商 + 模型”聚合；只有出现同名模型时才在模型名下方显示服务商。
- **真实用量。** 读取 DSH 会话日志中 `assistant/message` 记录的实际用量，不根据文本长度估算。
- **原生集成。** 使用 DSH 自己的输入框插槽、主题变量、Portal 与键盘交互，不修改 DSH 本体。

## 安装

### 从 GitHub 安装

在 DSH Desktop 或 Web 打开 **Plugins → Add plugin**，输入以下 Git 地址，安装后启用 **Session usage**：

```text
github:heriec/dsh-session-usage
```

或使用 DSH CLI：

```sh
dsh plugin --profile <profile> add github:heriec/dsh-session-usage
```

`<profile>` 是目标 DSH profile（例如 `web` 或 `desktop`）。仓库已包含构建好的 `dist/index.js` 和 `dist/client.js`，从 GitHub 安装不需要额外构建。

### 从源码安装

```sh
git clone https://github.com/heriec/dsh-session-usage.git
cd dsh-session-usage
pnpm install --frozen-lockfile
pnpm build
```

然后在 **Plugins → Add plugin → local directory** 中选择仓库根目录（不是 `dist/`）。修改源码后需要重新运行 `pnpm build`。

## 使用

点击输入框下方的 Token 数字即可打开用量浮层；点击浮层外部或按 <kbd>Esc</kbd> 关闭。有新的模型调用（包括子代理调用）后，入口和浮层会自动更新。

浮层展示：

- 整个会话树的合计；
- 主代理与子代理小计；
- 占比条，以及按服务商/模型列出的输入、输出、合计和占比表格。

模型名唯一时只显示模型名；多个服务商使用同名模型时，每行在模型名下方显示服务商。缺少服务商的记录独立分组，并显示为 **未知服务商**。

启用时插件会替换输入框下方的原生 `usage` 入口；在 Plugins 中禁用插件即可恢复原生入口。不要同时启用其他以相同优先级覆盖同一个 `usage` 插槽的插件。

## 统计口径

用量来自当前会话及其子代理日志中已记录的 `assistant/message.usage`。

- **子代理：** 通过 DSH 的子代理目录递归发现，并按会话 ID 去重。
- **分叉：** 忽略会话继承切点之前的事件，不重复计算从父会话复制来的历史。
- **输入：** 未命中缓存的输入 + 缓存读取 + 缓存写入。**输出：** 模型返回的输出数；推理 Token 已包含在输出中。
- **服务商/模型：** 只有服务商和模型都相同才合并为一行。
- **缺失数据：** 分支无法读取、外部子代理或不一致的用量记录会被标记为不完整，总量后显示 `*`，并且只统计已记录的数据。
- **显示取整：** K/M 仅用于显示，底层求和使用整数。

这是用量统计器，不是账单：不套用服务商价格，不显示账户余额，也不显示上下文窗口占用量。

## 隐私

- 所有逻辑都在 DSH 进程内本地运行；不发起网络请求、不收集遥测、不读取 API Key。
- 客户端只通过本机 loopback 与 DSH owner 通信，并且只读取用量汇总。
- 不修改 DSH 本体，也不改写已记录的用量。

## 兼容性

- 已在 DSH **0.4.0-rc.2** 验证；包声明 `engines.dsh: "^0.4.0-rc.2"`。
- 使用 DSH Client 插槽 API（`conversation.composer.dock`，`id: usage`）。未来 DSH 版本若调整插槽或优先级，需要相应更新。
- 外部子代理不会计入总量，并会将结果标记为不完整。

## 开发

需要 Node.js 24 和 pnpm 10。

```sh
pnpm install --frozen-lockfile
pnpm check       # 类型检查、构建、测试与语法检查
pnpm build       # 重新生成 dist/index.js 和 dist/client.js
```

`dist/` 会提交到仓库，因为 DSH 可以直接从 GitHub 安装。修改源码后请运行 `pnpm build` 并提交产物。

```text
src/host/       用量聚合、会话投影与 RPC 处理
src/client/     React 组件、浮层 Hook、格式化与样式
src/shared/     共享类型与 RPC 通道名
tests/          单元、集成与加载边界测试
docs/           架构说明和示例图
scripts/        esbuild 构建脚本
```

模块结构与数据流见 [docs/architecture.md](docs/architecture.md)。欢迎提交 issue 或 pull request，工作流见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

[MIT](LICENSE) © heriec
