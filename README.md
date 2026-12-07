# MedSeek 网页悬浮球

MedSeek 是面向医学资讯阅读的交互原型。在文章里点击悬浮球、术语或选中的文字，即可在原页面查看摘要、了解术语背景并继续追问。

## 本地运行

需要 Git 和 Node.js 22 或更高版本。项目使用原生 HTML、CSS、JavaScript 和 Node.js，无需安装 npm 依赖。

```bash
git clone https://github.com/2015105076/LYH--.git
cd LYH--
node server.js
```

打开 [主资讯演示页](http://127.0.0.1:3000/) 或 [第二篇示例资讯](http://127.0.0.1:3000/pimicotinib.html)。未配置 DeepSeek 时，侧边窗使用预设示例回答演示交互。

## 体验交互

1. 点击页面右侧「反馈」按钮下方的 MedSeek 悬浮球，打开「30秒看全文」。关闭提示气泡后，悬浮球仍可点击。
2. 点击正文中带下划线的术语，或选中文字后点击「问 MedSeek」，查看解释。
3. 点击推荐问题，或在侧边窗底部输入问题，继续围绕当前文章追问。
4. 窄屏使用底部抽屉，宽屏使用右侧栏。关闭后可以继续阅读原文。

## 接入 DeepSeek

```bash
cp .env.example .env
```

在 `.env` 中填写 `DEEPSEEK_API_KEY`，重启 `node server.js` 后刷新页面。服务默认使用 `deepseek-flash`，可通过 `DEEPSEEK_MODEL` 调整模型，通过 `PORT` 修改本地端口。修改端口后，请用新端口访问页面。

侧边窗通过本地 `/api/chat` 将当前资讯文本和对话上下文发送给 DeepSeek，逐段展示回答。界面显示「DeepSeek 实时」时使用模型回答，显示「演示回退」时使用预设示例。密钥仅由服务端读取，请将 `.env` 留在本地。

## 项目文件

| 路径 | 用途 |
| --- | --- |
| `index.html`、`pimicotinib.html` | 两篇示例资讯与悬浮球入口 |
| `medseek-drawer.js`、`medseek-drawer.css` | 悬浮球、页内侧边窗、术语交互与流式渲染 |
| `server.js` | 本地页面服务与 DeepSeek 流式接口 |
| `.env.example` | 环境变量配置模板 |
| `medseek.html` | 早期独立摘要页原型 |

产品设计见[资讯浏览页侧边窗 PRD](资讯浏览页侧边窗PRD_V2.0.md)，迭代过程见[实现记录](实现记录.md)。医学示例和模型输出仅供阅读演示与学习参考。
