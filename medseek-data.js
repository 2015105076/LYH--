// 本地演示数据；正式接入时由资讯、摘要与站内检索服务提供。
window.MEDSEEK_DEMO = {
  'fda-approval': {
    title: 'FDA获批｜匹米替尼获FDA批准用于腱鞘巨细胞瘤成人患者',
    url: 'index.html',
    sections: [
      { id:'summary', selector:'.lead', label:'AI总结资讯摘要', heading:'资讯摘要', text:'文章介绍了匹米替尼用于部分有症状腱鞘巨细胞瘤（TGCT）成人患者的获批资讯，并概述 MANEUVER 研究的疗效、安全性及用法用量。' },
      { id:'efficacy', selector:'.article .subhead:nth-of-type(1)', label:'了解 MANEUVER 研究疗效', heading:'疗效要点', text:'文章称，MANEUVER 研究第 25 周匹米替尼组客观缓解率为 56%，安慰剂组为 3.2%；患者报告结局及功能终点也有改善。' },
      { id:'safety', selector:'.article .subhead:nth-of-type(2)', label:'了解匹米替尼安全性', heading:'安全性要点', text:'文章列举的常见不良反应包括瘙痒、皮疹、水肿、疲乏和恶心等，并提示关注相关实验室检查异常。' },
      { id:'dosage', selector:'.article .section-title:nth-of-type(2)', label:'了解推荐用法用量', heading:'用法用量要点', text:'文章列出的推荐剂量为 50 mg，每日一次，口服；具体使用请查阅适用的处方信息。' }
    ],
    keywords:['匹米替尼','腱鞘巨细胞瘤','MANEUVER']
  },
  'pimicotinib-overview': {
    title:'匹米替尼与腱鞘巨细胞瘤：研究资讯', url:'pimicotinib.html',
    sections:[
      {id:'summary',selector:'.lead',label:'AI总结资讯摘要',heading:'资讯摘要',text:'这是一篇演示资讯，介绍匹米替尼、腱鞘巨细胞瘤和 MANEUVER 研究等关键词，并展示相关资讯的关联方式。'},
      {id:'progress',selector:'.article .section-title',label:'了解相关研究进展',heading:'研究进展要点',text:'示例资讯介绍了研究中可能关注的疗效、安全性与患者功能，并提及 MANEUVER 研究。'},
      {id:'related',selector:'.article .subhead',label:'了解站内相关资讯',heading:'相关资讯要点',text:'示例说明如何通过疾病、药物与研究名称关联站内资讯，并从阅读页面进入相关内容。'}
    ],
    keywords:['匹米替尼','腱鞘巨细胞瘤','MANEUVER']
  }
};
