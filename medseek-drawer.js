/* MedSeek 页内侧边窗伴读引擎（精简版）
 * 核心功能：
 * 1. 页内三态抽屉（移动端半屏/全屏，PC 宽屏右侧栏），零跳转保留阅读心流
 * 2. 独立贴边悬浮球（位于反馈按钮正下方）
 * 3. 核心能力聚焦：30秒看全文 + 文内术语点选 / 划词即查 + 多轮追问与追问胶囊
 * 4. 优先直连本地 /api/chat（DeepSeek 流式）；离线或未配置密钥时自动降级为高保真本地流式演示
 */
(function () {
  'use strict';

  // 高门槛医学词条（自动轻量标注，支持点词就地解释）
  const AUTO_TERMS = [
    '血清肌酐升高（不影响肾功能）',
    '腱鞘巨细胞瘤（TGCT）',
    'RECIST v1.1',
    'goniometry',
    'PROMIS',
    'MANEUVER',
    'BICR',
    'ORR',
    'DOR',
    'TGCT'
  ];

  // 高保真离线演示库（未启动本地服务或未配密钥时无缝可用）
  const DEMO_KNOWLEDGE = {
    summary: {
      content: `### 30秒看全文

| 维度 | 核心要点 |
| --- | --- |
| **核心事件** | 【原文依据】2026年11月10日，FDA 批准口服激酶抑制剂**匹米替尼（Pimicotinib）**用于手术切除可能导致功能恶化或严重并发症的有症状**腱鞘巨细胞瘤（TGCT）**成人患者。 |
| **试验设计** | 【原文依据】基于国际多中心、双盲、2:1 随机安慰剂对照 **MANEUVER（NCT05804045）**研究，按中国与非中国分层；入组需至少 1 处可测量病灶 ≥2 cm。 |
| **关键疗效** | 【原文依据】第 25 周 BICR 按 RECIST v1.1 评估的 **ORR 为 56%（95% CI: 42–68）vs 安慰剂组 3.2%**；中位 DOR 尚未达到，32 例缓解者中 91% DOR ≥6 个月、77% ≥12 个月；关节活动度（goniometry）、疼痛（BPI NRS）与躯体功能（PROMIS）均显著改善。 |
| **用法与安全** | 【原文依据】推荐剂量 **50 mg 口服每日一次**（空腹或随餐均可）。最常见不良反应（>20%）含瘙痒、皮疹、面部/眶周/外周水肿、疲乏、恶心、头痛；警惕**肝毒性、胚胎-胎儿毒性及血清肌酐升高（不影响肾功能）**。 |

- 【背景补充】**临床阅读速记**：匹米替尼为高选择性 CSF1R 抑制剂；若用药中出现孤立性血清肌酐升高但尿常规正常，多为肾小管转运体抑制所致的“假性升高”，建议加测**胱抑素 C（Cystatin C）**评估真实肾功能，并同步紧盯胆红素与肝酶以排查药物性肝损伤。`,
      suggestions: ['为什么血清肌酐升高却不影响肾功能？', '对比同类药培西达替尼的核心差异', 'MANEUVER 研究的入排与局限性有哪些？']
    },
    terms: {
      'TGCT': '**腱鞘巨细胞瘤（Tenosynovial Giant Cell Tumor）**：【背景补充】一种起源于关节滑膜、滑囊或腱鞘的罕见局部侵袭性软组织肿瘤，分为局限型和弥漫型。绝大多数为良性、极少远处转移，但弥漫型易复发并破坏关节功能。',
      '腱鞘巨细胞瘤（TGCT）': '**腱鞘巨细胞瘤（Tenosynovial Giant Cell Tumor）**：【背景补充】起源于关节滑膜或腱鞘的罕见软组织肿瘤，核心分子机制为 CSF1 过表达招募大量巨噬细胞。局限型多可手术根治，弥漫型易复发致残，是 CSF1R 抑制剂的主要适用人群。',
      'BICR': '**盲态独立中心审查（Blinded Independent Central Review）**：【背景补充】由独立于申办方和研究中心的影像学专家在不知晓分组的前提下统一判读影像，用来减少评估偏倚，是 FDA 认可客观缓解率（ORR）作为主要终点的重要质量保障。',
      'RECIST v1.1': '**实体瘤疗效评价标准 1.1 版**：【背景补充】肿瘤临床试验最通用的影像疗效标准，通过测量靶病灶最长径总和变化来界定完全缓解（CR）、部分缓解（PR，缩小 ≥30%）、疾病稳定（SD）和进展（PD）。',
      'ORR': '**客观缓解率（Objective Response Rate）**：【背景补充】肿瘤体积缩小达到预定标准（如 RECIST ≥30%）且维持一定时间的患者比例（CR + PR）。【原文依据】本试验第 25 周匹米替尼组为 56%，安慰剂组为 3.2%。',
      'DOR': '**缓解持续时间（Duration of Response）**：【背景补充】从首次评估达到缓解（CR/PR）到首次出现疾病进展或任何原因死亡的时间。【原文依据】匹米替尼组中位 DOR 尚未达到，77% 缓解者维持 ≥12 个月。',
      'goniometry': '**关节活动度测量（Goniometry）**：【背景补充】使用医用量角器客观测量受累关节（如膝、踝、髋）主动屈伸角度的方法，用于验证缩瘤是否真正转化为关节灵活度改善。',
      'PROMIS': '**患者报告结局测量信息系统（PROMIS）**：【背景补充】由美国 NIH 开发的标准化量表体系。生理功能 T 评分以普通人群均值 50、标准差 10 计分，分值提升说明患者日常躯体活动能力改善。',
      'MANEUVER': '**MANEUVER 研究（NCT05804045）**：【原文依据】评估匹米替尼 50 mg QD 对比安慰剂治疗有症状 TGCT 成人患者的国际多中心、双盲、2:1 随机 III 期临床试验，按中国与非中国分层。',
      '血清肌酐升高（不影响肾功能）': '**假性血清肌酐升高**：【背景补充】部分激酶抑制剂会抑制肾小管 OCT2/MATE1 转运体，减少肌酐主动分泌导致血肌酐数值升高，但真实肾小球滤过率（GFR）并未下降。临床上建议加测**胱抑素 C（Cystatin C）**来鉴别真性肾损伤。'
    }
  };

  // 轻量安全的 Markdown 渲染器（支持标题、加粗、列表、表格、来源徽章）
  function renderMarkdown(raw) {
    const escaped = String(raw || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const inline = text => text
      .replace(/【原文依据】/g, '<span class="ms-tag ms-tag-origin">原文依据</span>')
      .replace(/【背景补充】/g, '<span class="ms-tag ms-tag-bg">背景补充</span>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');

    const lines = escaped.split(/\r?\n/);
    let html = '';
    let inList = false;
    let tableRows = [];

    const flushList = () => { if (inList) { html += '</ul>'; inList = false; } };
    const flushTable = () => {
      if (!tableRows.length) return;
      const rows = tableRows.filter(r => !/^\|[\s:-]+\|$/.test(r.trim()));
      if (rows.length) {
        html += '<table>';
        rows.forEach((row, idx) => {
          const cells = row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
          const tag = idx === 0 ? 'th' : 'td';
          html += '<tr>' + cells.map(c => `<${tag}>${inline(c)}</${tag}>`).join('') + '</tr>';
        });
        html += '</table>';
      }
      tableRows = [];
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        flushList();
        flushTable();
        continue;
      }
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        flushList();
        tableRows.push(trimmed);
        continue;
      }
      flushTable();
      if (/^###\s+/.test(trimmed)) {
        flushList();
        html += `<h3>${inline(trimmed.replace(/^###\s+/, ''))}</h3>`;
      } else if (/^####\s+/.test(trimmed)) {
        flushList();
        html += `<h4>${inline(trimmed.replace(/^####\s+/, ''))}</h4>`;
      } else if (/^[-*•]\s+/.test(trimmed)) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${inline(trimmed.replace(/^[-*•]\s+/, ''))}</li>`;
      } else {
        flushList();
        html += `<p>${inline(trimmed)}</p>`;
      }
    }
    flushList();
    flushTable();
    return html;
  }

  function extractCleanArticle() {
    const title = document.querySelector('.title')?.innerText.trim() || document.title;
    const source = document.querySelector('.source')?.innerText.trim() || '';
    const lead = document.querySelector('.lead')?.innerText.trim() || '';
    const article = document.querySelector('.article')?.innerText.trim() || '';
    return {
      title,
      cleanText: [title, source, lead, article].filter(Boolean).join('\n\n')
    };
  }

  function decorateMedicalTerms(paragraphs) {
    const sortedTerms = [...AUTO_TERMS].sort((a, b) => b.length - a.length);
    const seen = new Set();
    paragraphs.forEach(p => {
      if (p.dataset.msDecorated) return;
      p.dataset.msDecorated = '1';
      let html = p.innerHTML;
      sortedTerms.forEach(term => {
        if (seen.has(term)) return;
        const idx = html.indexOf(term);
        if (idx !== -1) {
          seen.add(term);
          html = html.slice(0, idx) +
            `<span class="ms-term" tabindex="0" role="button" data-term="${term}" title="点击就地查看解释">${term}</span>` +
            html.slice(idx + term.length);
        }
      });
      p.innerHTML = html;
    });
  }

  function mount() {
    const articleMeta = extractCleanArticle();
    const paragraphs = Array.from(document.querySelectorAll('.lead p, .article p')).filter(p => p.innerText.trim().length > 10);
    if (!paragraphs.length) return;
    decorateMedicalTerms(paragraphs);

    // 1. 注入 DOM 结构（独立悬浮球 + 划词浮标 + 精简页内抽屉）
    const root = document.createElement('div');
    root.innerHTML = `
      <button class="ms-selection-tip hidden" id="ms-selection-tip" type="button"><span>✦</span> 问 MedSeek</button>

      <div class="ms-fab-wrap" id="ms-fab-wrap">
        <div class="ms-bubble collapsed" id="ms-bubble" aria-live="polite">
          <button class="ms-bubble-btn" id="ms-bubble-btn" type="button">30秒看全文 · 或划词提问</button>
          <button class="ms-bubble-close" id="ms-bubble-close" type="button" aria-label="收起提示">×</button>
        </div>
        <button class="ms-fab quiet" id="ms-fab" type="button" aria-label="打开 MedSeek 侧边窗" title="30秒看全文">
          <span style="font-size:20px;line-height:1">✦</span>
          <span class="ms-fab-dot" aria-hidden="true"></span>
        </button>
      </div>

      <div class="ms-backdrop" id="ms-backdrop"></div>

      <aside class="ms-drawer" id="ms-drawer" aria-label="MedSeek 伴读侧边窗" aria-hidden="true">
        <div class="ms-handle-bar" id="ms-handle-bar" title="点击切换半屏/全屏"><span class="ms-handle"></span></div>
        <header class="ms-header">
          <div class="ms-brand">
            <span class="ms-brand-icon" aria-hidden="true">✦</span>
            <span class="ms-brand-title">MedSeek · 30秒看全文</span>
            <span class="ms-engine-badge" id="ms-engine-badge">智能伴读</span>
          </div>
          <div class="ms-header-actions">
            <button class="ms-icon-btn ms-expand-btn" id="ms-expand-btn" type="button" aria-label="切换展开高度" title="切换半屏/全屏">⤢</button>
            <button class="ms-icon-btn" id="ms-close-btn" type="button" aria-label="收起侧边窗" title="收起并继续阅读">×</button>
          </div>
        </header>

        <div class="ms-body" id="ms-body"></div>

        <div class="ms-composer">
          <form class="ms-form" id="ms-form">
            <input class="ms-input" id="ms-input" type="text" placeholder="基于本文继续追问，或在正文划词提问…" autocomplete="off" aria-label="输入医学追问">
            <button class="ms-send" id="ms-send" type="submit" aria-label="发送问题">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11.3 21.2 3a.6.6 0 0 1 .8.7l-4 16.9a.6.6 0 0 1-1 .3l-4.7-4.1-2.6 2.6a.5.5 0 0 1-.8-.3l-.4-5.4L2 12.4a.6.6 0 0 1 0-1.1Z"/></svg>
            </button>
          </form>
        </div>
      </aside>
    `;
    document.body.appendChild(root);

    // 2. 状态管理
    const els = {
      fab: document.getElementById('ms-fab'),
      bubble: document.getElementById('ms-bubble'),
      bubbleBtn: document.getElementById('ms-bubble-btn'),
      bubbleClose: document.getElementById('ms-bubble-close'),
      backdrop: document.getElementById('ms-backdrop'),
      drawer: document.getElementById('ms-drawer'),
      handleBar: document.getElementById('ms-handle-bar'),
      expandBtn: document.getElementById('ms-expand-btn'),
      closeBtn: document.getElementById('ms-close-btn'),
      engineBadge: document.getElementById('ms-engine-badge'),
      body: document.getElementById('ms-body'),
      form: document.getElementById('ms-form'),
      input: document.getElementById('ms-input'),
      send: document.getElementById('ms-send'),
      selectionTip: document.getElementById('ms-selection-tip')
    };

    let isOpen = false;
    let isBusy = false;
    let bubbleDismissed = false;
    let bubbleTimer = null;
    let conversation = [];
    let selectedSnippet = '';

    function showBubble(text) {
      if (bubbleDismissed || isOpen) return;
      els.bubbleBtn.textContent = text;
      els.bubble.classList.remove('collapsed');
      els.fab.classList.remove('quiet');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => {
        els.bubble.classList.add('collapsed');
        els.fab.classList.add('quiet');
      }, 5500);
    }

    // 3. 抽屉开关与三态高度
    function openDrawer(options = {}) {
      isOpen = true;
      els.bubble.classList.add('collapsed');
      els.selectionTip.classList.add('hidden');
      document.body.classList.add('ms-drawer-open');
      els.backdrop.classList.add('open');
      els.drawer.classList.add('open');
      els.drawer.setAttribute('aria-hidden', 'false');

      if (options.term) {
        runTermExplain(options.term);
      } else if (els.body.children.length === 0) {
        runSummary();
      }
    }

    function closeDrawer() {
      isOpen = false;
      document.body.classList.remove('ms-drawer-open');
      els.backdrop.classList.remove('open');
      els.drawer.classList.remove('open', 'expanded');
      els.drawer.setAttribute('aria-hidden', 'true');
      els.fab.classList.add('quiet');
    }

    function setBusy(busy) {
      isBusy = busy;
      els.send.disabled = busy;
      els.input.disabled = busy;
    }

    function scrollBodyToBottom() {
      els.body.scrollTop = els.body.scrollHeight;
    }

    // 4. 渲染消息与推荐追问胶囊
    function appendUserMessage(text) {
      const div = document.createElement('div');
      div.className = 'ms-msg-user';
      div.textContent = text;
      els.body.appendChild(div);
      scrollBodyToBottom();
    }

    function createAiCard() {
      const card = document.createElement('div');
      card.className = 'ms-msg-ai';
      card.innerHTML = '<div class="ms-loading">正在整理本篇资讯要点<span class="ms-dots"></span></div>';
      els.body.appendChild(card);
      scrollBodyToBottom();
      return card;
    }

    function renderSuggestions(list) {
      els.body.querySelectorAll('.ms-suggestions').forEach(el => el.remove());
      if (!Array.isArray(list) || !list.length) return;
      const wrap = document.createElement('div');
      wrap.className = 'ms-suggestions';
      list.slice(0, 3).forEach(q => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ms-chip';
        btn.textContent = q;
        btn.addEventListener('click', () => {
          if (isBusy) return;
          askFollowUp(q);
        });
        wrap.appendChild(btn);
      });
      els.body.appendChild(wrap);
      scrollBodyToBottom();
    }

    function parseSuggestions(text) {
      const match = text.match(/<!--\s*SUGGESTIONS:\s*(\[[\s\S]*?\])\s*-->/);
      if (!match) return { clean: text.trim(), suggestions: [] };
      let suggestions = [];
      try { suggestions = JSON.parse(match[1]); } catch (_) {}
      return { clean: text.replace(match[0], '').trim(), suggestions };
    }

    // 5. 调用真实 DeepSeek 流式接口，失败时平滑降级为本地流式演示
    function canCallLocalApi() {
      return location.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(location.hostname);
    }

    async function streamSimulated(card, rawMarkdown, suggestions, badgeText) {
      els.engineBadge.textContent = badgeText || '交互演示';
      els.engineBadge.classList.remove('live');
      const chunks = rawMarkdown.match(/.{1,12}/gs) || [rawMarkdown];
      let acc = '';
      for (const piece of chunks) {
        acc += piece;
        card.innerHTML = renderMarkdown(acc);
        scrollBodyToBottom();
        await new Promise(r => setTimeout(r, 14));
      }
      card.innerHTML = renderMarkdown(rawMarkdown) + '<div class="ms-disclaimer">以上区分【原文依据】与【背景补充】，医疗信息仅供学习参考，不替代临床决策。</div>';
      renderSuggestions(suggestions);
      return rawMarkdown;
    }

    function getDemoResponse({ mode, term, userQuestion }) {
      if (mode === 'term' && term) {
        const exact = DEMO_KNOWLEDGE.terms[term];
        const content = exact
          ? `### 就地词条解释：${term}\n\n- ${exact}`
          : `### 就地解释：${term}\n\n- 【原文依据】该片段摘自当前资讯正文。\n- 【背景补充】当前为离线交互演示模式；启动本地服务并配置 DeepSeek 密钥后，将针对「${term}」结合全文生成实时医学解析。`;
        return { content, suggestions: ['为什么血清肌酐升高却不影响肾功能？', '对比同类药培西达替尼的核心差异'] };
      }
      if (userQuestion) {
        if (/肌酐|肾功能|胱抑素/.test(userQuestion)) {
          return {
            content: `### 追问解答：如何鉴别真/假性肌酐升高？\n\n- 【原文依据】处方信息明确提示血清肌酐升高（不影响肾功能）。\n- 【背景补充】**首选检查**：加测**血清胱抑素 C（Cystatin C）**并计算基于 Cystatin C 的 eGFR。因为 Cystatin C 不经肾小管 OCT2/MATE1 主动分泌，不受激酶抑制剂干扰。\n- 【背景补充】**临床判断**：若 Cystatin C 正常、尿常规无异常且无少尿，则支持假性升高，通常无需因肌酐轻度上升而停药；若 Cystatin C 同步升高，则按真性 AKI 排查脱水、肾毒性联用药等原因。`,
            suggestions: ['转氨酶和 CK 升高怎么监测？', '对比同类药培西达替尼的核心差异']
          };
        }
        if (/培西达替尼|同类|竞品|对比/.test(userQuestion)) {
          return {
            content: `### 追问解答：匹米替尼与同类 CSF1R 抑制剂横向参照\n\n| 维度 | 匹米替尼（MANEUVER） | 培西达替尼（ENLIVEN） |\n| --- | --- | --- |\n| **第25周 RECIST ORR** | 【原文依据】**56%**（vs 安慰剂 3.2%） | 【背景补充】约 39%（跨研究非头对头） |\n| **给药方式** | 【原文依据】**50 mg 每日一次**，不限餐食 | 【背景补充】每日两次，需配合低脂餐 |\n| **核心安全关注** | 【原文依据】肝毒性警示、酶学与假性肌酐升高 | 【背景补充】严重胆汁淤积性肝损伤黑框警告（REMS） |\n\n- 【背景补充】注：不同临床试验入组基线存在差异，以上为背景参考，实际选药须结合完整处方信息与可及性。`,
            suggestions: ['MANEUVER 研究的入排与局限性有哪些？', '50 mg 用药期间怎么随访？']
          };
        }
        if (/入排|局限|设计|分层/.test(userQuestion)) {
          return {
            content: `### 追问解答：MANEUVER 研究入排要点与局限性\n\n- 【原文依据】**入组核心**：确诊有症状 TGCT 成人、手术切除可能导致功能障碍或严重并发症、至少 1 处可测量病灶 ≥2 cm；按**中国与非中国**分层，2:1 随机对照安慰剂。\n- 【原文依据】**当前局限**：中位缓解持续时间（DOR）尚未达到，长期停药后复发规律与完整亚组数据仍有待后续随访公布。\n- 【背景补充】**临床外推意义**：局限型、可完整手术切除的 TGCT 仍以手术为主；中国分层设计为国内临床应用提供了更直接的人群桥接依据。`,
            suggestions: ['为什么血清肌酐升高却不影响肾功能？', '对比同类药培西达替尼的核心差异']
          };
        }
        return {
          content: `### 追问解答\n\n- 【原文依据】围绕当前医学资讯，原文重点报道了匹米替尼获 FDA 批准用于有症状 TGCT 成人患者的 MANEUVER 研究疗效、安全性与用法用量。\n- 【背景补充】针对你的问题「${userQuestion}」：当前处于本地离线演示模式，已为你保留多轮对话上下文；运行 \`node server.js\` 并配置 DeepSeek 密钥即可获得实时深度回答。`,
          suggestions: ['为什么血清肌酐升高却不影响肾功能？', '对比同类药培西达替尼的核心差异']
        };
      }
      return DEMO_KNOWLEDGE.summary;
    }

    async function requestAI({ mode, term, userQuestion, resetChat }) {
      if (isBusy) return;
      setBusy(true);
      if (resetChat) {
        els.body.innerHTML = '';
        conversation = [];
      }
      if (userQuestion) {
        appendUserMessage(userQuestion);
      }
      const card = createAiCard();

      const promptText = userQuestion
        ? `[当前任务：医学资讯追问] ${userQuestion}\n（请严格用【原文依据】与【背景补充】区分原文事实与外部医学知识，使用简洁 Markdown 输出，末尾另起一行附 <!--SUGGESTIONS:["追问1","追问2"]-->）`
        : mode === 'term'
          ? `任务【就地解释词条「${term}」】：一句话讲清医学定义，再结合本文语境说明其临床意义。\n要求：严格用【原文依据】与【背景补充】区分来源，使用简洁 Markdown，末尾另起一行附 <!--SUGGESTIONS:["追问1","追问2"]-->`
          : `任务【30秒看全文】：请用结构化短表格或短卡片（核心事件、试验设计、关键疗效、用法与安全 + 1条关键临床/机制背景）帮助医学专业读者在 30 秒内掌握全文主干。\n要求：严格用【原文依据】标注原文事实、用【背景补充】标注原文之外的医学背景知识；使用简洁 Markdown；末尾另起一行附 2-3 个下一步追问：<!--SUGGESTIONS:["追问1","追问2","追问3"]-->`;
      const nextMessages = [...conversation, { role: 'user', content: promptText }];

      if (canCallLocalApi()) {
        try {
          const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              articleTitle: articleMeta.title,
              pageText: articleMeta.cleanText,
              mode,
              term: term || '',
              messages: nextMessages
            })
          });
          if (!res.ok || !res.body) throw new Error('fallback');

          els.engineBadge.textContent = 'DeepSeek 实时';
          els.engineBadge.classList.add('live');

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '', reply = '';
          const processEvent = ev => {
            const data = ev.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n');
            if (!data || data.trim() === '[DONE]') return;
            const chunk = JSON.parse(data);
            const piece = chunk.choices?.[0]?.delta?.content;
            if (typeof piece === 'string' && piece) {
              reply += piece;
              const { clean } = parseSuggestions(reply);
              card.innerHTML = renderMarkdown(clean);
              scrollBodyToBottom();
            }
          };
          while (true) {
            const { value, done } = await reader.read();
            buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
            let match;
            while ((match = /\r?\n\r?\n/.exec(buffer))) {
              processEvent(buffer.slice(0, match.index));
              buffer = buffer.slice(match.index + match[0].length);
            }
            if (done) break;
          }
          if (buffer.trim()) processEvent(buffer);
          if (!reply.trim()) throw new Error('fallback');

          const { clean, suggestions } = parseSuggestions(reply);
          card.innerHTML = renderMarkdown(clean) + '<div class="ms-disclaimer">以上区分【原文依据】与【背景补充】，AI 回答仅供参考，不替代临床判断。</div>';
          const fallbackSug = getDemoResponse({ mode, term }).suggestions;
          renderSuggestions(suggestions.length ? suggestions : fallbackSug);
          conversation.push({ role: 'user', content: promptText }, { role: 'assistant', content: clean });
          setBusy(false);
          return;
        } catch (_) {
          // 服务端未配置密钥或离线时，自动平滑回退到高保真演示流
        }
      }

      const demo = getDemoResponse({ mode, term, userQuestion });
      const text = await streamSimulated(card, demo.content, demo.suggestions, canCallLocalApi() ? '演示回退' : '交互演示');
      conversation.push({ role: 'user', content: promptText }, { role: 'assistant', content: text });
      setBusy(false);
    }

    function runSummary() {
      requestAI({ mode: 'summary', resetChat: true });
    }

    function runTermExplain(term) {
      requestAI({ mode: 'term', term, userQuestion: `就地解释：${term}`, resetChat: els.body.children.length === 0 });
    }

    function askFollowUp(question) {
      requestAI({ mode: 'summary', userQuestion: question, resetChat: false });
    }

    // 6. 绑定交互事件
    els.fab.addEventListener('click', () => {
      if (isOpen) closeDrawer();
      else openDrawer();
    });
    els.bubbleBtn.addEventListener('click', () => openDrawer());
    els.bubbleClose.addEventListener('click', () => {
      bubbleDismissed = true;
      els.bubble.classList.add('collapsed');
      els.fab.classList.add('quiet');
    });
    els.backdrop.addEventListener('click', closeDrawer);
    els.closeBtn.addEventListener('click', closeDrawer);
    els.expandBtn.addEventListener('click', () => els.drawer.classList.toggle('expanded'));
    els.handleBar.addEventListener('click', () => els.drawer.classList.toggle('expanded'));

    // 多轮追问表单（不预填，发送后清空）
    els.form.addEventListener('submit', e => {
      e.preventDefault();
      const q = els.input.value.trim();
      if (!q || isBusy) return;
      els.input.value = '';
      askFollowUp(q);
    });

    // 点击文中高门槛术语直接就地解释
    document.addEventListener('click', e => {
      const termEl = e.target.closest('.ms-term');
      if (!termEl) return;
      openDrawer({ term: termEl.dataset.term });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen) closeDrawer();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('ms-term')) {
        e.preventDefault();
        openDrawer({ term: e.target.dataset.term });
      }
    });

    // 划词自动填充并触发 MedSeek
    function updateSelectionTip() {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      if (!text || text.length < 2 || text.length > 80 || !sel.rangeCount) {
        els.selectionTip.classList.add('hidden');
        return;
      }
      const anchorEl = sel.anchorNode?.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
      if (!anchorEl || !anchorEl.closest('.content')) {
        els.selectionTip.classList.add('hidden');
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      selectedSnippet = text;
      els.selectionTip.style.left = `${Math.min(window.innerWidth - 80, Math.max(80, rect.left + rect.width / 2))}px`;
      els.selectionTip.style.top = `${Math.max(54, rect.top - 8)}px`;
      els.selectionTip.classList.remove('hidden');
    }
    document.addEventListener('mouseup', () => setTimeout(updateSelectionTip, 10));
    document.addEventListener('touchend', () => setTimeout(updateSelectionTip, 40));
    els.selectionTip.addEventListener('click', () => {
      const snippet = selectedSnippet;
      els.selectionTip.classList.add('hidden');
      window.getSelection()?.removeAllRanges();
      if (snippet) openDrawer({ term: snippet });
    });

    // 首次进入文章 1.2 秒后给出轻量引导气泡
    setTimeout(() => {
      if (!isOpen && !bubbleDismissed) showBubble('30秒看全文 · 或划词提问');
    }, 1200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
