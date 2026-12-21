/* ============================================================
   夏天 · 每日单词模块 · 作文本子功能
   归属个人词汇本体系：作文 CRUD / 分类管理 / 联动词汇本
   ============================================================ */
(function () {
    const { $, $$, esc, toast, fmtDate, fmtDateShort } = window.U;
    const DATA = window.DATA;
    const Store = window.Store;

    const DEFAULT_CATS = [
        { id: 'c1', name: '四级作文' },
        { id: 'c2', name: '书信' },
        { id: 'c3', name: '议论文' },
        { id: 'c4', name: '日常随笔' },
        { id: 'c5', name: '考场范文' }
    ];

    let essays = Store.get('essays', []);
    let cats = Store.get('essayCats', DEFAULT_CATS);

    /* ---------- BEC 商务写作预置范文（原创撰写，一次性种子） ----------
       题型依据 BEC 中级（B2 Business Vantage）写作：
       Part 1 内部沟通 40–50 词（备忘录/邮件/便条）；
       Part 2 商务信函/报告/建议书 120–140 词。
       用 becSeedV1 标记保证只注入一次：用户删掉分类或范文后不会重复添加，
       也不会覆盖用户已有的作文与分类。 */
    const BEC_ESSAYS = [
        {
            id: 'bec1', title: 'BEC小作文·备忘录：会议改期通知',
            content: `To: Sales Team
From: Office Manager
Date: 12 May
Subject: Change of meeting time

Please note that Thursday's sales meeting has been moved from 10 a.m. to 2 p.m. because the regional director is visiting in the morning. The meeting room remains the same. Please bring your updated figures.`,
            translation: '致销售团队：周四销售会议因区域总监上午来访，由上午10点改到下午2点，会议室不变，请带上最新数据。',
            notes: '【结构】备忘录四要素 To/From/Date/Subject + 正文三句：变更内容→原因→要求。约45词。\n【句型】Please note that...（请注意）；has been moved from...to...（由…改到…）；remains the same（保持不变）。'
        },
        {
            id: 'bec2', title: 'BEC小作文·邮件：请求提供报价信息',
            content: `Dear Mr Carter,

I am preparing next quarter's budget and need your latest price list for packaging materials. Could you also confirm whether bulk discounts apply to orders over 5,000 units? I would appreciate a reply by Friday.

Best regards,
Li Wei`,
            translation: '卡特先生：我正在做下季度预算，需要您最新的包装材料价目表。另请确认5000件以上订单是否有批量折扣。希望周五前回复。',
            notes: '【结构】称呼→背景一句→两个请求→时限→落款。约42词，信息点全覆盖。\n【句型】Could you also confirm whether...（能否确认是否…）；I would appreciate a reply by...（希望在…前回复）。'
        },
        {
            id: 'bec3', title: 'BEC小作文·便条：请同事代接客户',
            content: `Dear Anna,

I have to leave early today for a dentist appointment. A client, Mr Novak, is arriving at 4 p.m. to collect the samples. Could you meet him in reception and give him the blue folder on my desk? Thanks very much.

Tom`,
            translation: '安娜：我今天要提前离开去看牙医。客户诺瓦克先生下午4点来取样品，能否请你在前台接待他，并把我桌上的蓝色文件夹交给他？非常感谢。',
            notes: '【结构】便条无需日期：称呼→原因→具体请求→致谢→署名。语气半正式。\n【句型】I have to leave early today（我今天得提前走）；Could you meet him...and give him...（能否接待他并把…交给他）。'
        },
        {
            id: 'bec4', title: 'BEC大作文·报告：配送延误投诉分析',
            content: `Report on Delivery Delays

Introduction
This report examines the recent rise in customer complaints about late deliveries and suggests ways to improve the service.

Findings
Complaints have doubled since March. Most delays occur on Fridays, when order volume is highest, and many customers say they receive no warning that their parcel will be late. Drivers also report that the current routing software often sends them to the same area twice.

Recommendations
Firstly, an extra driver should be employed for Friday afternoons. Secondly, customers should receive a text message whenever a delay is expected. Finally, the routing software should be updated before the busy summer season.

Conclusion
With these changes, delivery times should return to normal within two months.`,
            translation: '关于配送延误的报告：投诉自3月以来翻倍，多发生在订单量最高的周五，且客户未收到延误通知；路线软件也常重复派单。建议：周五下午增派司机、延误时短信通知客户、夏季旺季前更新软件。预计两个月内恢复正常。',
            notes: '【结构】报告四段：Introduction（目的）→Findings（现状）→Recommendations（建议）→Conclusion。约125词，小标题必须有。\n【句型】This report examines...and suggests...；Firstly/Secondly/Finally 分层建议；should be employed/updated 被动语态显正式。'
        },
        {
            id: 'bec5', title: 'BEC大作文·建议书：引入在线培训',
            content: `Proposal for Online Staff Training

Introduction
This proposal recommends introducing an online training programme for all customer service staff.

Current situation
At present, new employees travel to head office for two days of training. This is expensive, and staff in regional branches often wait weeks for a place. Training quality also varies between sessions.

Proposal
An online programme would allow staff to learn at their own pace, at any branch. Short video lessons could cover product knowledge and complaint handling, followed by a brief online test. The initial cost is modest, and the material can be updated easily when products change.

Conclusion
Online training would save money, reduce waiting time and ensure consistent quality. I recommend a three-month trial starting in September.`,
            translation: '在线员工培训建议书：目前新员工需赴总部培训两天，成本高、地区分部等待久、质量参差。建议引入在线培训：自定进度、视频课程+在线测试、成本低且易更新。建议9月起试行三个月。',
            notes: '【结构】建议书：Introduction→Current situation（问题）→Proposal（方案+好处）→Conclusion（明确建议）。约130词。\n【句型】This proposal recommends introducing...；would allow staff to...；I recommend a three-month trial starting in...。'
        },
        {
            id: 'bec6', title: 'BEC大作文·投诉信：办公椅质量问题',
            content: `Dear Ms Green,

I am writing to complain about the 40 office chairs delivered to our company on 3 April (order number 7781). Within two weeks, the wheels on nine chairs had broken, and several others make a loud noise whenever they are moved.

This is disappointing, as we chose your company because of its reputation for quality. Our staff now have to share the remaining chairs, which is affecting their work.

I would be grateful if you could replace the faulty chairs free of charge, or refund the full amount. Please contact me this week to arrange collection of the damaged items.

I look forward to your reply.

Yours sincerely,
Chen Jie
Office Manager`,
            translation: '格林女士：投诉4月3日交付的40把办公椅（订单7781）：两周内9把轮子损坏，另几把移动时噪音很大。员工只能共用剩余椅子，影响工作。请免费更换问题椅子或全额退款，并于本周联系安排取回。',
            notes: '【结构】投诉信：目的→问题细节（数量/时间/订单号）→影响→明确诉求→期待回复。语气坚定但礼貌。约125词。\n【句型】I am writing to complain about...；I would be grateful if you could...or refund...；arrange collection of...。'
        },
        {
            id: 'bec7', title: 'BEC大作文·询价信：批量订购文具',
            content: `Dear Sir or Madam,

I am writing to enquire about prices for a bulk order of office supplies. Our company is opening a new branch and will need notebooks, pens, printer paper and folders for around 60 employees.

Could you please send me your catalogue and price list? I would also like to know what discount you offer for large orders, and whether delivery to our office in Suzhou is free of charge. In addition, please confirm how long delivery normally takes after an order is placed.

We hope to place our first order next month and, if prices are competitive, to become a regular customer.

Yours faithfully,
Wang Fang
Purchasing Assistant`,
            translation: '询价信：公司新开分部，需为约60名员工批量采购笔记本、笔、打印纸和文件夹。请寄目录与价目表，并告知大额订单折扣、苏州办公室是否免运费、正常交货时长。计划下月首单，价格有竞争力将长期合作。',
            notes: '【结构】询价信：背景→三个问题（目录/折扣/运费交期）→合作意向。称呼不知姓名用 Dear Sir or Madam，落款 Yours faithfully。约125词。\n【句型】I am writing to enquire about...；whether delivery...is free of charge；if prices are competitive。'
        },
        {
            id: 'bec8', title: 'BEC大作文·道歉信：发票金额错误',
            content: `Dear Mr Smith,

Thank you for your email of 6 May regarding invoice number 2045. I am very sorry that we charged you for 200 units instead of the 120 you ordered. This was due to an error in our new invoicing system.

We have already issued a corrected invoice, which is attached, and the difference will be refunded to your account within five working days. We have also checked all recent invoices to make sure the same mistake has not affected other customers.

Please accept our apologies for any inconvenience caused. We value your business and hope to continue working with you.

Yours sincerely,
Liu Yang
Accounts Department`,
            translation: '史密斯先生：感谢您5月6日关于2045号发票的邮件。非常抱歉误收了200件而非您订购的120件，系新开票系统错误。更正发票已附上，差额将在5个工作日内退回；我们也已核查近期所有发票。请接受歉意。',
            notes: '【结构】道歉信：致谢+道歉→原因→补救措施→预防措施→再次致歉。约125词。\n【句型】I am very sorry that we charged you for...instead of...；within five working days；Please accept our apologies for any inconvenience caused。'
        },
        {
            id: 'bec9', title: 'BEC大作文·报告：员工弹性工作调查',
            content: `Report on Staff Views on Flexible Working

Introduction
The purpose of this report is to summarise the results of a recent staff survey on flexible working hours.

Findings
Of the 120 employees who replied, 78% said they would like to start work earlier and finish earlier. Parents of young children were especially keen, as this would help with school journeys. However, some managers were concerned that customers might find it harder to contact staff in the late afternoon.

Recommendations
It is recommended that flexible hours be introduced on a trial basis, with core hours from 10 a.m. to 3 p.m. when everyone must be available. The scheme should be reviewed after six months.

Conclusion
Flexible working is clearly popular and, with core hours, should not harm customer service.`,
            translation: '员工弹性工作调查报告：120名回复者中78%希望早来早走，幼儿家长尤为支持；部分经理担心下午晚些时候客户联系不便。建议试行弹性工时，核心时段10点至15点全员在岗，六个月后评估。',
            notes: '【结构】报告：目的→调查数据（百分比+群体差异+反对意见）→建议→结论。数据引用是加分点。约130词。\n【句型】The purpose of this report is to summarise...；Of the 120 employees who replied, 78% said...；It is recommended that...be introduced on a trial basis。'
        },
        {
            id: 'bec10', title: 'BEC大作文·建议书：参加海外展会',
            content: `Proposal for Attending the Canton Fair

Introduction
This proposal suggests that our company should exhibit at the Canton Fair next spring in order to find overseas distributors for our kitchen products.

Reasons
At present, most of our sales are domestic, yet enquiries from South-East Asia have increased steadily this year. The fair attracts thousands of international buyers, and two of our main competitors already exhibit there. A small stand would cost far less than opening an overseas office.

Plan
I propose booking a standard stand, sending two sales staff for five days, and preparing English brochures and product samples. Follow-up emails would be sent to all visitors who leave their contact details.

Conclusion
Exhibiting at the fair is a low-cost way to test foreign markets. I recommend approving the budget this month so that a good stand can be secured.`,
            translation: '参加广交会建议书：为厨具产品寻找海外经销商。目前以国内销售为主，但东南亚询盘持续增长；展会吸引大量国际买家，两个主要竞争对手已参展，小展位成本远低于设海外办事处。计划订标准展位、派两名销售、备英文册与样品并跟进访客。建议本月批准预算。',
            notes: '【结构】建议书：Introduction→Reasons（市场机会+竞对+成本对比）→Plan（具体安排）→Conclusion（催批预算）。约135词。\n【句型】This proposal suggests that...should exhibit at...in order to...；far less than...；so that a good stand can be secured。'
        }
    ];

    function seedBecEssays() {
        if (Store.get('becSeedV1', false)) return;
        let cat = cats.find(c => c.id === 'bec' || c.name === 'BEC商务写作');
        if (!cat) {
            cat = { id: 'bec', name: 'BEC商务写作' };
            cats.push(cat);
            Store.set('essayCats', cats);
        }
        const base = Date.now();
        let added = 0;
        BEC_ESSAYS.forEach((b, i) => {
            if (essays.some(e => e.id === b.id)) return;
            essays.push({
                id: b.id, title: b.title, content: b.content,
                translation: b.translation, notes: b.notes,
                cats: [cat.id], fav: false,
                created: base - i * 1000, updated: base - i * 1000
            });
            added++;
        });
        if (added) Store.set('essays', essays);
        Store.set('becSeedV1', true);
    }
    seedBecEssays();
    let filterCat = 'all';
    let searchKw = '';
    let editingId = null;     // null = 新建
    let viewingId = null;
    let selCats = [];         // 编辑/移动时临时选中的分类

    /* ---------- 字典抓取（联动词汇本） ---------- */
    function findInDict(word) {
        const lw = (word || '').toLowerCase();
        for (const src of [DATA.DAILY_WORDS, DATA.CET4_WORDS]) {
            if (!src || !src.length) continue;
            const hit = src.find(w => (w.w || '').toLowerCase() === lw);
            if (hit) return { w: hit.w, p: hit.p || '', m: hit.m || '', e: hit.e || '', et: hit.et || '' };
        }
        return null;
    }

    function catNamesOf(ids) {
        return (ids || []).map(cid => {
            const c = cats.find(x => x.id === cid);
            return c ? c.name : '';
        }).filter(Boolean);
    }

    /* ---------- 列表渲染 ---------- */
    function render() {
        renderCatFilter();
        const list = $('#essayList');
        let arr = essays.slice().sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0));
        if (filterCat !== 'all') arr = arr.filter(e => (e.cats || []).includes(filterCat));
        if (searchKw) {
            const k = searchKw.toLowerCase();
            arr = arr.filter(e => ((e.title || '') + ' ' + (e.content || '') + ' ' + (e.translation || '') + ' ' + (e.notes || '')).toLowerCase().includes(k));
        }
        if (!arr.length) {
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">📝</div><p>${essays.length ? '没有匹配的作文' : '作文本还是空的'}</p><span>${essays.length ? '试试调整搜索或分类' : '点右上角「＋ 新建作文」开始第一篇'}</span></div>`;
            return;
        }
        list.innerHTML = arr.map(e => {
            const names = catNamesOf(e.cats);
            const preview = (e.content || '').replace(/\s+/g, ' ').slice(0, 90);
            const tprev = (e.translation || '').replace(/\s+/g, ' ').slice(0, 50);
            return `<div class="essay-card ${e.fav ? 'fav' : ''}" data-id="${e.id}">
                <div class="essay-card-head">
                    <div class="essay-card-title">${esc(e.title || '未命名作文')}</div>
                    <button class="essay-card-fav ${e.fav ? 'on' : ''}" data-fav="${e.id}" aria-label="收藏">${e.fav ? '★' : '☆'}</button>
                </div>
                <div class="essay-card-preview">${esc(preview)}${preview.length >= 90 ? '…' : ''}</div>
                ${tprev ? `<div class="essay-card-trans">${esc(tprev)}…</div>` : ''}
                <div class="essay-card-foot">
                    <div class="essay-card-cats">${names.length ? names.map(n => `<span class="essay-tag">${esc(n)}</span>`).join('') : '<span class="essay-tag muted">未分类</span>'}</div>
                    <span class="essay-card-date">${fmtDateShort(e.updated || e.created || Date.now())}</span>
                </div>
            </div>`;
        }).join('');
        $$('.essay-card', list).forEach(card => card.addEventListener('click', () => openView(card.dataset.id)));
        $$('[data-fav]', list).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); toggleFav(b.dataset.fav); }));
    }

    function renderCatFilter() {
        const box = $('#essayCatFilter');
        const chips = [`<button class="essay-cat-chip ${filterCat === 'all' ? 'active' : ''}" data-cat="all">全部</button>`]
            .concat(cats.map(c => `<button class="essay-cat-chip ${filterCat === c.id ? 'active' : ''}" data-cat="${c.id}">${esc(c.name)}</button>`));
        box.innerHTML = chips.join('');
        $$('.essay-cat-chip', box).forEach(ch => ch.addEventListener('click', () => { filterCat = ch.dataset.cat; render(); }));
    }

    /* ---------- 编辑弹窗 ---------- */
    function renderCatPick(sel) {
        const box = $(sel);
        if (!cats.length) { box.innerHTML = `<span class="essay-tag muted">暂无分类，可在「分类管理」中创建</span>`; return; }
        box.innerHTML = cats.map(c => `<button class="essay-cat-toggle ${selCats.includes(c.id) ? 'on' : ''}" data-cat="${c.id}">${esc(c.name)}</button>`).join('');
        $$('.essay-cat-toggle', box).forEach(b => b.addEventListener('click', () => {
            const cid = b.dataset.cat;
            if (selCats.includes(cid)) selCats = selCats.filter(x => x !== cid);
            else selCats.push(cid);
            b.classList.toggle('on');
        }));
    }

    function openEdit(id) {
        editingId = id || null;
        if (id) {
            const e = essays.find(x => x.id === id); if (!e) return;
            $('#essayEditTitle').textContent = '编辑作文';
            $('#essayFTitle').value = e.title || '';
            $('#essayFContent').value = e.content || '';
            $('#essayFTrans').value = e.translation || '';
            $('#essayFNotes').value = e.notes || '';
            selCats = (e.cats || []).slice();
        } else {
            $('#essayEditTitle').textContent = '新建作文';
            $('#essayFTitle') && ($('#essayFTitle').value = '');
            $('#essayFTitle').value = '';
            $('#essayFContent').value = '';
            $('#essayFTrans').value = '';
            $('#essayFNotes').value = '';
            selCats = [];
        }
        renderCatPick('#essayCatPick');
        $('#essayEditModal').style.display = 'flex';
        setTimeout(() => $('#essayFContent').focus(), 50);
    }

    function saveEdit() {
        const content = $('#essayFContent').value.trim();
        if (!content) { toast('请输入英文全文'); return; }
        const title = $('#essayFTitle').value.trim() || (content.split(/\s+/).slice(0, 8).join(' ') || '未命名作文');
        const translation = $('#essayFTrans').value.trim();
        const notes = $('#essayFNotes').value.trim();
        if (editingId) {
            const e = essays.find(x => x.id === editingId);
            if (e) { e.title = title; e.content = content; e.translation = translation; e.notes = notes; e.cats = selCats.slice(); e.updated = Date.now(); }
            toast('已保存修改');
        } else {
            essays.unshift({ id: 'e' + Date.now(), title, content, translation, notes, cats: selCats.slice(), fav: false, created: Date.now(), updated: Date.now() });
            toast('已保存到作文本');
        }
        Store.set('essays', essays);
        $('#essayEditModal').style.display = 'none';
        render();
    }

    /* ---------- 查看弹窗 ---------- */
    function openView(id) {
        const e = essays.find(x => x.id === id); if (!e) return;
        viewingId = id;
        $('#essayViewTitle').textContent = e.title || '未命名作文';
        const names = catNamesOf(e.cats);
        $('#essayViewBody').innerHTML = `
            <div class="essay-view-cats">${names.length ? names.map(n => `<span class="essay-view-cat">${esc(n)}</span>`).join('') : '<span class="essay-view-cat muted">未分类</span>'}</div>
            <label class="field-label">英文全文</label>
            <div class="essay-view-en" id="essayViewEn">${esc(e.content || '')}</div>
            ${e.translation ? `<label class="field-label">中文翻译</label><div class="essay-view-cn">${esc(e.translation)}</div>` : ''}
            ${e.notes ? `<label class="field-label">写作笔记</label><div class="essay-view-notes">${esc(e.notes)}</div>` : ''}
            <p class="essay-view-hint">💡 在英文正文中选中单词，可一键加入「我的词汇本」</p>`;
        $('#essayFavBtn').textContent = e.fav ? '★ 已收藏' : '☆ 收藏';
        $('#essayFavBtn').classList.toggle('active', !!e.fav);
        $('#essayViewModal').style.display = 'flex';
    }

    /* ---------- 选中单词 → 加入词汇本 ---------- */
    function onSelect() {
        setTimeout(() => {
            const sel = window.getSelection();
            if (!sel || sel.isCollapsed) { hideSelBtn(); return; }
            const text = sel.toString().trim();
            if (!text) { hideSelBtn(); return; }
            const en = $('#essayViewEn');
            let node = sel.anchorNode;
            while (node && node !== document.body) {
                if (node === en) break;
                node = node.parentNode;
            }
            if (!en || node !== en) { hideSelBtn(); return; }
            const rect = sel.getRangeAt(0).getBoundingClientRect();
            const btn = $('#essaySelAdd');
            btn.style.display = 'block';
            btn.style.top = (rect.bottom + 8) + 'px';
            btn.style.left = Math.max(8, rect.left) + 'px';
        }, 10);
    }
    function hideSelBtn() { const b = $('#essaySelAdd'); if (b) b.style.display = 'none'; }

    function linkSelection() {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) return;
        const text = sel.toString();
        const words = (text.match(/[A-Za-z][A-Za-z'’-]*/g) || []).map(w => w.toLowerCase());
        const uniq = [...new Set(words)];
        if (!uniq.length) { toast('请选中英文单词'); return; }
        let added = 0, skipped = 0;
        for (const w of uniq) {
            const found = findInDict(w);
            const ok = window.WordsModule && window.WordsModule.addWord ? window.WordsModule.addWord(found ? found : { w }) : false;
            if (ok) added++; else skipped++;
        }
        sel.removeAllRanges();
        hideSelBtn();
        toast(added ? `已加入词汇本 ${added} 个生词${skipped ? `，${skipped} 个已存在` : ''}` : '词汇本已存在这些词');
    }

    /* ---------- 分类管理 ---------- */
    function openCatManage() { renderCatManage(); $('#essayCatModal').style.display = 'flex'; }
    function renderCatManage() {
        const box = $('#essayCatManageList');
        if (!cats.length) { box.innerHTML = `<div class="empty-state"><div class="empty-icon">🏷️</div><p>还没有分类</p><span>在上方输入名称添加</span></div>`; return; }
        box.innerHTML = cats.map((c, i) => `<div class="essay-cat-row" data-id="${c.id}">
            <span class="essay-cat-order">${i + 1}</span>
            <input type="text" class="essay-cat-rename" data-id="${c.id}" value="${esc(c.name)}" maxlength="20">
            <button class="icon-btn" data-up="${c.id}" aria-label="上移">↑</button>
            <button class="icon-btn" data-down="${c.id}" aria-label="下移">↓</button>
            <button class="icon-btn danger" data-del="${c.id}" aria-label="删除">🗑</button>
        </div>`).join('');
        $$('.essay-cat-rename', box).forEach(inp => inp.addEventListener('change', () => {
            const c = cats.find(x => x.id === inp.dataset.id);
            if (c) { c.name = inp.value.trim() || c.name; Store.set('essayCats', cats); renderCatFilter(); }
        }));
        $$('[data-up]', box).forEach(b => b.addEventListener('click', () => moveCat(b.dataset.up, -1)));
        $$('[data-down]', box).forEach(b => b.addEventListener('click', () => moveCat(b.dataset.down, 1)));
        $$('[data-del]', box).forEach(b => b.addEventListener('click', () => delCat(b.dataset.del)));
    }
    function addCat() {
        const inp = $('#essayNewCatName'); const name = inp.value.trim();
        if (!name) { toast('请输入分类名称'); return; }
        cats.push({ id: 'c' + Date.now(), name });
        Store.set('essayCats', cats);
        inp.value = ''; renderCatManage(); renderCatFilter();
        toast('已添加分类');
    }
    function moveCat(id, dir) {
        const i = cats.findIndex(x => x.id === id); if (i < 0) return;
        const j = i + dir; if (j < 0 || j >= cats.length) return;
        const t = cats[i]; cats[i] = cats[j]; cats[j] = t;
        Store.set('essayCats', cats); renderCatManage(); renderCatFilter();
    }
    function delCat(id) {
        cats = cats.filter(c => c.id !== id);
        essays.forEach(e => { if (e.cats) e.cats = e.cats.filter(c => c !== id); });
        Store.set('essayCats', cats); Store.set('essays', essays);
        renderCatManage(); renderCatFilter(); render();
        toast('已删除分类（作文保留）');
    }

    /* ---------- 移动分类（单篇） ---------- */
    function openMove(id) {
        viewingId = id;
        const e = essays.find(x => x.id === id);
        selCats = (e && e.cats ? e.cats : []).slice();
        renderCatPick('#essayMoveCats');
        $('#essayMoveModal').style.display = 'flex';
    }
    function saveMove() {
        const e = essays.find(x => x.id === viewingId);
        if (e) { e.cats = selCats.slice(); e.updated = Date.now(); Store.set('essays', essays); }
        $('#essayMoveModal').style.display = 'none';
        render();
        toast('已更新分类');
    }

    /* ---------- 收藏 / 删除 ---------- */
    function toggleFav(id) {
        const e = essays.find(x => x.id === id); if (!e) return;
        e.fav = !e.fav; e.updated = Date.now();
        Store.set('essays', essays); render();
        if ($('#essayViewModal').style.display !== 'none' && viewingId === id) {
            $('#essayFavBtn').textContent = e.fav ? '★ 已收藏' : '☆ 收藏';
            $('#essayFavBtn').classList.toggle('active', !!e.fav);
        }
        toast(e.fav ? '已收藏' : '已取消收藏');
    }
    function delEssay(id) {
        essays = essays.filter(e => e.id !== id);
        Store.set('essays', essays);
        $('#essayViewModal').style.display = 'none';
        render();
        toast('已删除');
    }

    /* ---------- 供全局搜索调用 ---------- */
    function search(q) {
        const query = (q || '').toLowerCase();
        if (!query) return [];
        return essays.filter(e => ((e.title || '') + ' ' + (e.content || '') + ' ' + (e.translation || '') + ' ' + (e.notes || '')).toLowerCase().includes(query))
            .slice(0, 20)
            .map(e => ({ id: e.id, title: e.title || '未命名作文', snippet: (e.content || '').replace(/\s+/g, ' ').slice(0, 60) }));
    }
    function openEssay(id) {
        const tab = $$('#wordBankTabs .tab-chip').find(t => t.dataset.bank === 'essay');
        if (tab) { $$('#wordBankTabs .tab-chip').forEach(t => t.classList.remove('active')); tab.classList.add('active'); }
        $('#wordStudyView').style.display = 'none';
        $('#wordSearchView').style.display = 'none';
        $('#wordbookListView').style.display = 'none';
        $('#wordReviewView').style.display = 'none';
        const sv = $('#statsView'); if (sv) sv.style.display = 'none';
        $('#essayView').style.display = 'block';
        render();
        openView(id);
    }

    function show() {
        $('#wordStudyView').style.display = 'none';
        $('#wordSearchView').style.display = 'none';
        $('#wordbookListView').style.display = 'none';
        $('#wordReviewView').style.display = 'none';
        const sv = $('#statsView'); if (sv) sv.style.display = 'none';
        $('#essayView').style.display = 'block';
        render();
    }

    /* ---------- 初始化 ---------- */
    function init() {
        $('#essayNewBtn').addEventListener('click', () => openEdit(null));
        $('#essayCatManageBtn').addEventListener('click', openCatManage);
        $('#essayWordbookBtn').addEventListener('click', () => { if (window.WordsModule && window.WordsModule.showEssayStudy) window.WordsModule.showEssayStudy(); });
        $('#essaySearch').addEventListener('input', e => { searchKw = e.target.value.trim(); render(); });

        $('#essayEditClose').addEventListener('click', () => $('#essayEditModal').style.display = 'none');
        $('#essayEditCancel').addEventListener('click', () => $('#essayEditModal').style.display = 'none');
        $('#essaySaveBtn').addEventListener('click', saveEdit);

        $('#essayViewClose').addEventListener('click', () => { $('#essayViewModal').style.display = 'none'; hideSelBtn(); });
        $('#essayEditFromView').addEventListener('click', () => { $('#essayViewModal').style.display = 'none'; openEdit(viewingId); });
        $('#essayMoveCatBtn').addEventListener('click', () => openMove(viewingId));
        $('#essayFavBtn').addEventListener('click', () => toggleFav(viewingId));
        $('#essayDelBtn').addEventListener('click', () => delEssay(viewingId));

        $('#essayCatClose').addEventListener('click', () => $('#essayCatModal').style.display = 'none');
        $('#essayCatDone').addEventListener('click', () => $('#essayCatModal').style.display = 'none');

        // 所有作文弹窗：点遮罩关闭 + Esc 关闭（分类管理曾因卡片超高、
        // 关闭按钮被顶出屏幕而无法退出，这里给足关闭入口）
        ['#essayEditModal', '#essayViewModal', '#essayCatModal', '#essayMoveModal'].forEach(sel => {
            const modal = $(sel);
            modal.addEventListener('click', e => {
                if (e.target === modal) { modal.style.display = 'none'; hideSelBtn(); }
            });
        });
        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape') return;
            ['#essayMoveModal', '#essayCatModal', '#essayEditModal', '#essayViewModal'].forEach(sel => {
                const modal = $(sel);
                if (modal.style.display !== 'none') { modal.style.display = 'none'; hideSelBtn(); }
            });
        });
        $('#essayAddCatBtn').addEventListener('click', addCat);
        $('#essayNewCatName').addEventListener('keydown', e => { if (e.key === 'Enter') addCat(); });

        $('#essayMoveClose').addEventListener('click', () => $('#essayMoveModal').style.display = 'none');
        $('#essayMoveSave').addEventListener('click', saveMove);

        // 选中英文单词 → 浮动「加入词汇本」
        const body = $('#essayViewBody');
        body.addEventListener('mouseup', onSelect);
        body.addEventListener('touchend', onSelect);
        $('#essaySelAdd').addEventListener('click', linkSelection);
        document.addEventListener('selectionchange', () => {
            const sel = window.getSelection();
            if (!sel || sel.isCollapsed) hideSelBtn();
        });
    }

    window.EssayModule = { init, show, search, openEssay };
})();
