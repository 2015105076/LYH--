// 从当前资讯页读取文本，并在同一浏览会话中交给 MedSeek 页面。
(function () {
  const link = document.querySelector('#recommend-link');
  if (!link) return;
  const text = selector => document.querySelector(selector)?.innerText.trim() || '';
  link.addEventListener('click', () => {
    const id = document.body.dataset.articleId;
    const sectionId = new URL(link.href, location.href).searchParams.get('section') || 'summary';
    const section = window.MEDSEEK_DEMO[id]?.sections.find(item => item.id === sectionId);
    const heading = section && document.querySelector(section.selector);
    let focusText = '';
    if (heading && sectionId !== 'summary') {
      const parts = [heading.innerText.trim()];
      for (let node = heading.nextElementSibling; node && !/^H[1-3]$/.test(node.tagName); node = node.nextElementSibling) {
        if (node.innerText.trim()) parts.push(node.innerText.trim());
      }
      focusText = parts.join('\n\n');
    }
    const content = {
      id, sectionId, pageText: document.body.innerText.trim(), title: text('.title'), date: text('.date'), source: text('.source'),
      lead: text('.lead'), original: text('.fda'), body: text('.article'),
      reference: text('.reference'), focusText
    };
    try { sessionStorage.removeItem('medseek-article'); sessionStorage.setItem('medseek-article', JSON.stringify(content)); }
    catch (error) { console.warn('无法保存当前资讯内容', error); }
  });
})();
