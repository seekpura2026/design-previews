/* Reelveta · 白页 Blank Studio · 固定示例数据（全部虚构，仅作原型演示） */
const RV_DATA = {
  app: {
    name: 'Reelveta',
    tagline: 'AI 商业影像创作'
  },
  user: {
    name: '林夏',
    initial: '林',
    role: '岚屿品牌内容负责人'
  },
  tokens: {
    available: 12480,
    reserved: 1200,
    expiring: 4800,
    expireDate: '2026-12-31'
  },
  project: {
    id: 'PRJ-LY-0116',
    name: '岚屿 · 屿雾香薰 MY 15s',
    draft: 'D-042',
    savedAt: '14:32'
  },
  product: {
    name: '岚屿 · 屿雾无火香薰 120ml',
    shortName: '屿雾无火香薰 120ml',
    sku: 'LY-DIFF-120-SSC',
    price: 'RM 79',
    factsVersion: 'v3',
    facts: ['海盐 × 雪松香调', '8 周持续留香', '天然藤条 · 无火更安心', '120ml 礼盒装']
  },
  market: {
    name: '马来西亚',
    language: 'Bahasa Melayu（马来语）',
    audience: '25–35 岁城市租房青年',
    channel: 'TikTok Shop MY 信息流'
  },
  specs: {
    ratio: '9:16',
    resolution: '1080×1920',
    fps: '30fps',
    duration: '15.0s'
  },
  intent: '为马来西亚市场做一条 15 秒竖屏广告，突出下班后的松弛感与 8 周留香，投 TikTok Shop。',
  brief: '下班后的 15 分钟，把客厅变成一座小岛：暖光、藤条、深呼吸。突出海盐雪松香调与 8 周留香，结尾落到 RM79 与 TikTok Shop。',
  directions: [
    {
      id: 'C1',
      name: '下班后的 15 分钟小岛',
      tag: '推荐',
      tone: '生活化 · 松弛感 · 暖光',
      premise: '从下班回家的 15 分钟切入，把客厅变成一座小岛，结尾落到 8 周留香与 RM79。'
    },
    {
      id: 'C2',
      name: '8 周留香的秘密',
      tag: '测评',
      tone: '对比测评 · 快节奏',
      premise: '用倒计时与香调对比，讲清楚一瓶 120ml 无火香薰为什么能留香 8 周。'
    },
    {
      id: 'C3',
      name: 'RM79 的礼物',
      tag: '礼盒',
      tone: '开箱 · 礼赠 · 生活方式',
      premise: '礼盒开箱开场，突出 120ml 礼盒装与 RM79 价格，适合节日与乔迁送礼。'
    }
  ],
  shots: [
    {
      id: 'S01',
      time: '0.0–2.5s',
      title: 'Hook · 藤条入瓶',
      visual: '近景藤条插入香薰瓶，暖光。',
      vo: 'Penat balik kerja? Rumah anda boleh rasa macam pulau kecil.',
      cn: '下班累了？家也可以像座小岛。',
      art: 'reeds'
    },
    {
      id: 'S02',
      time: '2.5–6.0s',
      title: '居家场景 · 下班后',
      visual: 'Aina 把香薰放到床头/玄关，坐下翻书。',
      vo: 'Rumah kecil pun boleh tenang.',
      cn: '小户型也能安静下来。',
      art: 'room'
    },
    {
      id: 'S03',
      time: '6.0–10.5s',
      title: '产品香调 · 海盐雪松',
      visual: '香薰瓶旋转特写，香调字卡。',
      vo: 'Garam laut, kayu cedar — segar dan lembut untuk ruang kecil.',
      cn: '海盐与雪松，清新柔和，适合小空间。',
      art: 'product'
    },
    {
      id: 'S04',
      time: '10.5–15.0s',
      title: '礼盒 CTA · 品牌落版',
      visual: '礼盒与 LANYU 落版，价格定格。',
      vo: '8 minggu wangi, tanpa api. RM79 di TikTok Shop.',
      cn: '8 周留香，无火更安心。TikTok Shop 售价 RM79。',
      art: 'gift'
    }
  ],
  budget: {
    plan: 'PLAN-042-v2',
    validUntil: '2026-12-23 15:10',
    items: [
      { name: '创意与专业稿件', desc: 'Brief / 脚本 / 分镜整理', qty: '1 项 · 固定', tokens: 180 },
      { name: '画面生成 · 4 镜', desc: '9:16 画面生成', qty: '4 × 480', tokens: 1920 },
      { name: '配音 · Nur 马来语', desc: '马来语女声 · 1.0×', qty: '1 条', tokens: 160 },
      { name: '字幕与本地化', desc: 'Bahasa Melayu 字幕校对', qty: '1 条', tokens: 140 },
      { name: '合成渲染', desc: '1080×1920 / 30fps / 15s', qty: '1 条', tokens: 300 }
    ],
    estimated: 2700,
    max: 3240,
    afterAvailable: 9240,
    afterReserved: 4440,
    settled: { actual: 2700, released: 540, available: 9780, reserved: 1200 }
  },
  task: {
    id: 'TASK-LY-042',
    authorized: 3240,
    estimated: 2700,
    items: [
      { id: 'doc', name: '创意与专业稿件', desc: 'Brief / 脚本 / 分镜整理', tokens: 180, status: 'done' },
      { id: 'S01', name: 'S01 画面生成', desc: 'Hook · 藤条入瓶', tokens: 480, status: 'done' },
      { id: 'S02', name: 'S02 画面生成', desc: '居家场景 · 下班后', tokens: 480, status: 'done' },
      { id: 'S03', name: 'S03 画面生成', desc: '产品香调 · 海盐雪松', tokens: 480, status: 'failed', reason: '生成服务响应超时，未扣费，可免费重试 1 次' },
      { id: 'S04', name: 'S04 画面生成', desc: '礼盒 CTA · 品牌落版', tokens: 480, status: 'done' },
      { id: 'voice', name: '配音 · Nur', desc: '马来语女声 · 1 条', tokens: 160, status: 'done' },
      { id: 'subtitle', name: '字幕 · BM', desc: 'Bahasa Melayu · 1 条', tokens: 140, status: 'done' },
      { id: 'render', name: '合成渲染', desc: '1080×1920 / 30fps / 15s', tokens: 300, status: 'waiting' }
    ]
  },
  versions: {
    v1: {
      id: 'v1',
      label: 'v1 初版交付',
      date: '2026-12-22',
      duration: '14.8s',
      source: '初始版本',
      hook: '香薰瓶静物',
      title: '成片 · 14.8s 马来语字幕版',
      art: 'still',
      subtitle: 'Garam laut & kayu cedar — tenang untuk rumah kecil.',
      files: [
        { key: 'mp4', name: '成片 MP4', meta: '1080×1920 · 14.8s · 30fps · 18.2 MB' },
        { key: 'srt', name: '字幕 SRT', meta: 'Bahasa Melayu · 4 条' },
        { key: 'wav', name: '配音 WAV', meta: '马来语 · Nur · 48kHz' },
        { key: 'jpg', name: '封面 JPG', meta: '1080×1920 · 香薰瓶静物' }
      ]
    },
    v2: {
      id: 'v2',
      label: 'v2 当前交付',
      date: '2026-12-23',
      duration: '15.0s',
      source: 'TASK-LY-042',
      hook: '藤条入瓶特写',
      title: '成片 · 15s 马来语字幕版',
      art: 'reeds',
      subtitle: 'Penat balik kerja? Rumah anda boleh rasa macam pulau kecil.',
      files: [
        { key: 'mp4', name: '成片 MP4', meta: '1080×1920 · 15.0s · 30fps · 18.6 MB' },
        { key: 'srt', name: '字幕 SRT', meta: 'Bahasa Melayu · 4 条 · UTF-8' },
        { key: 'wav', name: '配音 WAV', meta: '马来语 · Nur · 48kHz' },
        { key: 'jpg', name: '封面 JPG', meta: '1080×1920 · 藤条入瓶' }
      ]
    },
    diffs: [
      '0.0–2.5s Hook 改为「藤条入瓶特写」',
      '新增字幕「8 minggu wangi, tanpa api」',
      '结尾 1.5s 增加 RM79 价格定格'
    ]
  }
};

window.RV_DATA = RV_DATA;
