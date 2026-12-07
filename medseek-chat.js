(() => {
  const answer = document.querySelector('#summary');
  const source = document.querySelector('#source-note');
  const form = document.querySelector('#composer');
  const input = document.querySelector('#message');
  const button = form.querySelector('button');
  const followup = document.querySelector('#followup');
  const conversation = [];
  answer.style.whiteSpace = 'pre-wrap';
  function setBusy(busy) { button.disabled = busy; input.disabled = busy; button.style.opacity = busy ? '.5' : ''; }
  async function ask(question, initial) {
    setBusy(true);
    const target = initial ? answer : followup;
    target.classList.remove('hidden');
    target.style.whiteSpace = 'pre-wrap';
    target.textContent = '整理中……';
    const next = [...conversation, {role:'user',content:question}];
    try {
      const response = await fetch('/api/chat', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pageText:currentArticle.pageText,messages:next})});
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || '请求失败，请重试。');
      }
      if (!response.body) throw new Error('未收到回答，请重试。');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '', reply = '', complete = false, truncated = false;
      const processEvent = event => {
        const data = event.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
        if (!data) return;
        if (data.trim() === '[DONE]') { complete = true; return; }
        const chunk = JSON.parse(data);
        if (chunk.error) throw new Error('DeepSeek 返回错误，请重试。');
        const choice = chunk.choices?.[0];
        if (choice?.finish_reason === 'length') truncated = true;
        const piece = choice?.delta?.content;
        if (typeof piece === 'string' && piece) { reply += piece; target.textContent = reply; }
      };
      while (true) {
        const {value, done} = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), {stream:!done});
        let match;
        while ((match = /\r?\n\r?\n/.exec(buffer))) {
          processEvent(buffer.slice(0, match.index));
          buffer = buffer.slice(match.index + match[0].length);
        }
        if (done) break;
      }
      if (buffer.trim()) processEvent(buffer);
      if (!complete) throw new Error('回答中断，请重试。');
      if (!reply.trim()) throw new Error('DeepSeek 未返回有效内容，请重试。');
      if (truncated) target.textContent += '\n\n回答未完整输出，请缩小问题范围后重试。';
      conversation.push({role:'user',content:question},{role:'assistant',content:reply});
      if (!initial) input.value = '';
    } catch (error) {
      const message = error.message || '请求失败，请重试。';
      target.textContent = target.textContent && target.textContent !== '整理中……' ? target.textContent + '\n\n' + message : message;
    }
    finally { setBusy(false); }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || !currentArticle?.pageText) return;
    ask(question, false);
  });
  if (!currentArticle?.pageText) {
    answer.textContent = '未能读取当前资讯，请返回资讯页并重新点击 MedSeek 入口。';
    source.textContent = '未获取到资讯原文。'; setBusy(true);
  } else if (location.protocol !== 'http:' || !['localhost','127.0.0.1'].includes(location.hostname)) {
    answer.textContent = '请先启动本地服务，再从终端显示的本地地址打开资讯页面。'; setBusy(true);
  } else {
    const initial = focus.id === 'summary' ? '请整理这篇资讯中的重要信息，概括研究或事件、关键数据、适用范围、局限和来源。' : `请整理这篇资讯的重要信息，并重点介绍“${focus.heading}”。`;
    ask(initial, true);
  }
})();
