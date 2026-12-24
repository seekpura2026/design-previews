/* ITPURA Commerce · 长明 Always-On — fictional sample data (all money in integer cents) */
(function () {
  const REGIONS = {
    'us-west': { id: 'us-west', label: '美西 · US West', short: '美西', ip: true },
    'us-east': { id: 'us-east', label: '美东 · US East', short: '美东', ip: false }
  };

  const ADDONS = {
    ip: { key: 'ip', name: '独享静态 IP', price: 8000, unit: '月', kind: 'recurring', note: '绑定到主设备，可随主设备迁移' },
    seat: {
      key: 'seat', name: '授权软件席位', kind: 'choice', note: '独立周期 · 邀请交付',
      options: [
        { id: 'none', label: '不添加', price: 0 },
        { id: 'std', label: 'Standard', price: 15000, note: '个人开发' },
        { id: 'pro', label: 'Professional', price: 30000, note: '团队与 CI' }
      ]
    },
    setup: { key: 'setup', name: '开发环境配置', price: 9900, unit: '次', kind: 'onetime', note: '一次性 · 主设备验收后远程完成' }
  };

  const PRODUCTS = {
    'mac-mini-m4': {
      id: 'mac-mini-m4', cat: 'computing', catLabel: '计算设备', name: 'Mac mini M4', art: 'm4',
      sub: '面向开发与 AI 工作流的独享 Mac。',
      skus: [
        { sku: 'M4-16-256', label: '16 GB · 256 GB', price: 69900, note: '日常开发、自动化与轻量服务' },
        { sku: 'M4-24-512', label: '24 GB · 512 GB', price: 99900, note: '本地模型、多容器与构建' }
      ],
      regions: ['us-west', 'us-east'],
      stock: { 'us-west': 3, 'us-east': 2 },
      plans: [1, 3, 12],
      addons: ADDONS
    },
    'mac-mini-pro': {
      id: 'mac-mini-pro', cat: 'computing', catLabel: '计算设备', name: 'Mac mini M4 Pro', art: 'pro',
      sub: '为高负载构建与本地推理准备的更多算力。',
      skus: [
        { sku: 'PRO-24-512', label: '24 GB · 512 GB', price: 129900, note: '专业构建、多模型并行与持续集成' }
      ],
      regions: ['us-west'],
      stock: { 'us-west': 2 },
      plans: [1, 3, 12],
      addons: ADDONS
    }
  };

  const STEPS = [
    { n: '01', title: '选规格与租期', text: '挑好内存、存储、机房与 1 / 3 / 12 个月租期，需要时加上 IP、软件席位与一次性配置。' },
    { n: '02', title: '确认账单并支付', text: '结算页写清首次应付与下次续费金额；支持银行卡、电子钱包与 USDT，条款在确认前冻结。' },
    { n: '03', title: '交付后远程连接', text: '人工完成交付后，在「我的服务」验证身份查看连接地址与凭据，续费与售后都跟着服务走。' }
  ];

  const FAQS = [
    { q: '付款后多久可以拿到设备？', a: '人工交付通常在 2 小时内完成。交付后「我的服务」会显示连接地址与授权凭据，首次查看凭据需要二次验证。' },
    { q: '续费会自动扣款吗？', a: '默认手动续费。每期开始前 3 天生成下一期账单；也可以提前续费多个周期。未开始的续费期可以按原净额全额退回，当前已开始的期次保持不变。' },
    { q: '可以只退还 IP 或附加服务吗？', a: '可以。订单分项独立计算实付；退还独享 IP 不影响主设备继续使用。已开始的期次需转人工售后核对剩余价值。' }
  ];

  const SEED_ORDER_1 = {
    id: 'ORD-261128-042', customer: '陈屿', email: 'chen.yu@example.com',
    createdAt: '2026-11-28 10:42', status: 'paid', statusLabel: '已支付', payMethod: '银行卡 · Stripe 尾号 4242',
    title: '2 × Mac mini M4 + 独享静态 IP',
    lines: [
      { name: 'Mac mini M4', meta: '16 GB / 256 GB · 美西 US West · 1 个月', qty: 2, unit: 69900, total: 139800 },
      { name: '独享静态 IP', meta: '月付 · 绑定到 Mac mini M4 · 02 号机', qty: 1, unit: 8000, total: 8000 }
    ],
    subtotal: 147800, coupon: { code: 'SAVE100', amount: 10000 }, total: 137800,
    allocations: [
      { serviceId: 'SVC-M4-01', label: 'Mac mini M4 · 01 号机', net: 65170 },
      { serviceId: 'SVC-M4-02', label: 'Mac mini M4 · 02 号机', net: 65171 },
      { serviceId: 'SVC-IP-01', label: '独享静态 IP', net: 7459 }
    ],
    serviceIds: ['SVC-M4-01', 'SVC-M4-02', 'SVC-IP-01']
  };

  const SEED_ORDER_2 = {
    id: 'ORD-261205-019', customer: '周宁', email: 'zhou.ning@example.com',
    createdAt: '2026-12-05 14:20', status: 'paid', statusLabel: '已支付', payMethod: '电子钱包 · Waffo',
    title: '独享静态 IP',
    lines: [
      { name: '独享静态 IP', meta: '月付 · 美西 US West', qty: 1, unit: 8000, total: 8000 }
    ],
    subtotal: 8000, coupon: null, total: 8000,
    allocations: [{ serviceId: 'SVC-IP-02', label: '独享静态 IP', net: 8000 }],
    serviceIds: ['SVC-IP-02']
  };

  const SEED_ORDER_3 = {
    id: 'ORD-261222-016', customer: '陈屿', email: 'chen.yu@example.com',
    createdAt: '2026-12-22 18:05', status: 'paid', statusLabel: '已支付', payMethod: '银行卡 · Stripe 尾号 4242',
    title: 'Mac mini M4 · 02 号机续费 1 个月',
    lines: [
      { name: 'Mac mini M4 续费', meta: '02 号机 · 16 GB / 256 GB · 2026-12-28 → 2027-01-28', qty: 1, unit: 69900, total: 69900 }
    ],
    subtotal: 69900, coupon: null, total: 69900,
    allocations: [{ serviceId: 'SVC-M4-02', label: 'Mac mini M4 · 02 号机 · 续费期', net: 69900 }],
    serviceIds: ['SVC-M4-02']
  };

  const SEED_SERVICES = [
    {
      id: 'SVC-M4-02', customer: '陈屿', kind: 'device', productId: 'mac-mini-m4', name: 'Mac mini M4', unitLabel: '02 号机',
      spec: '16 GB / 256 GB', region: '美西 · US West', regionId: 'us-west', plan: '1 个月', price: 69900,
      status: 'active', orderId: 'ORD-261128-042', net: 65171,
      period: { start: '2026-11-28', end: '2026-12-28', usedDays: 27, totalDays: 30 },
      renewals: [{ id: 'PER-261222-02', start: '2026-12-28', end: '2027-01-28', amount: 69900, orderId: 'ORD-261222-016', paidAt: '2026-12-22' }],
      parentId: null,
      delivery: { host: 'usw2-m4-02.itpura.example', user: 'chenyu-02', secret: 'tp-9F3K-7Q2M-X4D8', region: '美西机房 · US West', note: 'SSH 登录后按连接指南完成初始化；凭据仅本人二次验证后可见。' }
    },
    {
      id: 'SVC-M4-01', customer: '陈屿', kind: 'device', productId: 'mac-mini-m4', name: 'Mac mini M4', unitLabel: '01 号机',
      spec: '16 GB / 256 GB', region: '美西 · US West', regionId: 'us-west', plan: '1 个月', price: 69900,
      status: 'active', orderId: 'ORD-261128-042', net: 65170,
      period: { start: '2026-11-28', end: '2026-12-28', usedDays: 27, totalDays: 30 },
      renewals: [], parentId: null,
      delivery: { host: 'usw2-m4-01.itpura.example', user: 'chenyu-01', secret: 'tp-4B8N-2R6V-J7W1', region: '美西机房 · US West', note: 'SSH 登录后按连接指南完成初始化；凭据仅本人二次验证后可见。' }
    },
    {
      id: 'SVC-IP-01', customer: '陈屿', kind: 'ip', productId: 'dedicated-ip', name: '独享静态 IP', unitLabel: 'IP · 主设备 02 号机',
      spec: '美西 · 独享静态 IP', region: '美西 · US West', regionId: 'us-west', plan: '1 个月', price: 8000,
      status: 'active', orderId: 'ORD-261128-042', net: 7459,
      period: { start: '2026-11-28', end: '2026-12-28', usedDays: 27, totalDays: 30 },
      renewals: [], parentId: 'SVC-M4-02',
      delivery: { ip: '203.0.113.42', gateway: '203.0.113.1', note: '仅用于 02 号机出站；配置指南随交付邮件发送。' }
    },
    {
      id: 'SVC-IP-02', customer: '周宁', kind: 'ip', productId: 'dedicated-ip', name: '独享静态 IP', unitLabel: 'IP · 独立服务',
      spec: '美西 · 独享静态 IP', region: '美西 · US West', regionId: 'us-west', plan: '1 个月', price: 8000,
      status: 'active', orderId: 'ORD-261205-019', net: 8000,
      period: { start: '2026-12-05', end: '2027-01-05', usedDays: 20, totalDays: 31 },
      renewals: [], parentId: null,
      delivery: { ip: '203.0.113.87', gateway: '203.0.113.1', note: '仅用于独立服务；退款确认后停止转发。' }
    }
  ];

  const SEED_REFUNDS = [
    {
      id: 'REF-261225-01', customer: '陈屿', email: 'chen.yu@example.com', orderId: 'ORD-261128-042', serviceId: 'SVC-IP-01',
      target: { kind: 'current', label: '独享静态 IP · 第 1 期 / 共 1 期', period: '2026-11-28 → 2026-12-28', started: true },
      amount: 7459, reason: '不再需要这个 IP 地址', state: 'requested', createdAt: '2026-12-25 09:14',
      history: [
        { at: '2026-12-25 09:14', label: '客户提交退款申请', note: '目标：独享静态 IP · 第 1 期 · ¥74.59' },
        { at: '2026-12-25 09:14', label: '系统核对通过', note: '该单位实付 ¥74.59，无其他处理中退款；独立设备服务继续有效。' }
      ]
    },
    {
      id: 'REF-261225-02', customer: '陈屿', email: 'chen.yu@example.com', orderId: 'ORD-261128-042', serviceId: 'SVC-M4-02',
      target: { kind: 'original', label: 'Mac mini M4 · 02 号机 · 原购期', period: '2026-11-28 → 2026-12-28', started: true },
      amount: 65171, reason: '设备不再使用，申请退订原购期', state: 'blocked', createdAt: '2026-12-25 09:31',
      blockReason: '订单存在未开始的已付续费期（2026-12-28 → 2027-01-28 · ¥699.00）。单次原购终止退款需连设备一并回收，会影响该续费权益。',
      renewalOption: { periodId: 'PER-261222-02', amount: 69900, period: '2026-12-28 → 2027-01-28' },
      history: [
        { at: '2026-12-25 09:31', label: '客户提交退款申请', note: '目标：Mac mini M4 · 02 号机 · 原购期 · ¥651.71' },
        { at: '2026-12-25 09:31', label: '系统阻断', note: '检测到已付续费期 ¥699.00（未开始），原购退款暂不可执行。' }
      ]
    },
    {
      id: 'REF-261224-03', customer: '周宁', email: 'zhou.ning@example.com', orderId: 'ORD-261205-019', serviceId: 'SVC-IP-02',
      target: { kind: 'current', label: '独享静态 IP · 第 1 期 / 共 1 期', period: '2026-12-05 → 2027-01-05', started: true },
      amount: 8000, reason: '更换网络方案', state: 'unknown', createdAt: '2026-12-24 16:08',
      history: [
        { at: '2026-12-24 16:08', label: '客户提交退款申请', note: '目标：独享静态 IP · 第 1 期 · ¥80.00' },
        { at: '2026-12-24 16:10', label: '退款已发起', note: '已向渠道提交 ¥80.00 退款，等待渠道回执。' },
        { at: '2026-12-24 16:45', label: '回执未知', note: '渠道响应超时。退款锁保持，资金暂挂，服务期限不变。' }
      ]
    }
  ];

  const STATE_LABELS = {
    requested: '待审核', processing: '退款中', refunded: '已退款', rejected: '已拒绝',
    blocked: '原购退款受阻', unknown: '回执未知', withdrawn: '已撤回', converted: '已改退续费期'
  };

  const REFUND_TABS = [
    { id: 'todo', label: '需处理' },
    { id: 'all', label: '全部' },
    { id: 'done', label: '已完成' }
  ];

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  window.ITPURA_DATA = {
    brand: { name: 'ITPURA', product: 'ITPURA Commerce', tagline: '专属计算资源与数字服务' },
    today: '2026-12-25',
    user: { name: '陈屿', email: 'chen.yu@example.com' },
    operator: { name: '周岚', role: '财务运营', initial: '周' },
    regions: REGIONS,
    products: PRODUCTS,
    extraServices: [
      { id: 'dedicated-ip', name: '独享静态 IP', from: 8000, unit: '月', note: '美西 / 美东 · 独享出口，可随主设备迁移' },
      { id: 'software-seat', name: '授权软件席位', from: 15000, unit: '月', note: 'Standard / Professional · 授权邀请交付' },
      { id: 'dev-setup', name: '开发环境配置', from: 9900, unit: '次', note: '一次性 · 远程完成并验收' }
    ],
    steps: STEPS,
    faqs: FAQS,
    coupons: { SAVE100: { code: 'SAVE100', amount: 10000, label: 'SAVE100', desc: '立减 ¥100.00' } },
    stateLabels: STATE_LABELS,
    refundTabs: REFUND_TABS,
    initialState() {
      return {
        cart: [
          { id: 'G-SEED-1', productId: 'mac-mini-m4', sku: 'M4-16-256', region: 'us-west', plan: 1, qty: 1, addons: { ip: true, seat: 'none', setup: false }, selected: true }
        ],
        orders: clone([SEED_ORDER_1, SEED_ORDER_2, SEED_ORDER_3]),
        services: clone(SEED_SERVICES),
        refunds: clone(SEED_REFUNDS),
        tickets: [],
        coupon: null,
        couponError: '',
        lastOrderId: null,
        editingGroupId: null,
        seq: 20
      };
    }
  };
})();
