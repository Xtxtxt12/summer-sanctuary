/* ============================================================
   夏天 · 每日单词学习引擎（2026-12-21 全面升级）
   借鉴头部背单词 App 的功能思路（不使用其文案/题库/品牌）：
   - 先回忆后揭晓（墨墨/扇贝式分级：不认识 / 模糊 / 认识）
   - SM-2 简化间隔重复：到期复习自动进入今日队列（艾宾浩斯抗遗忘）
   - 语境例句 + 发音朗读（不背单词式语境学习，例句来自本站词库）
   - 主动回忆：拼写模式、听音选义（百词斩/扇贝式多维训练）
   - 今日进度环、新学/复习计数、连续打卡
   数据：新增 summer_wordSrs / summer_wordDaily / summer_wordGoal，
   旧键（wordProgress/wordGroups/wordMastered/customWords 等）只读迁移、不改写。
   ============================================================ */
(function () {
    'use strict';
    var U = window.U, Store = window.Store, DATA = window.DATA;
    if (!U || !Store || !DATA) return;
    var $ = U.$, $$ = U.$$, esc = U.esc, toast = U.toast;

    /* ---------- 日期工具 ---------- */
    function pad(n) { return String(n).padStart(2, '0'); }
    function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function todayKey() { return keyOf(new Date()); }
    function addDays(key, n) {
        var p = key.split('-').map(Number);
        var d = new Date(p[0], p[1] - 1, p[2] + n);
        return keyOf(d);
    }

    /* ---------- SRS 存储 ---------- */
    var SRS_KEY = 'wordSrs', DAILY_KEY = 'wordDaily', GOAL_KEY = 'wordGoal';
    function loadSrs() { var s = Store.get(SRS_KEY, {}); return (s && typeof s === 'object') ? s : {}; }
    function saveSrs(s) { Store.set(SRS_KEY, s); }
    function loadDaily() { var s = Store.get(DAILY_KEY, {}); return (s && typeof s === 'object') ? s : {}; }
    function srsId(bank, w) { return bank + '|' + String(w || '').toLowerCase(); }

    // 一次性迁移：旧「已掌握」→ 长间隔；旧「已浏览分组」→ 今日到期复习。旧键保留不动。
    function migrate() {
        if (Store.get('wordSrsMigrated', false)) return;
        var srs = loadSrs(), today = todayKey(), changed = false;
        var mastered = Store.get('wordMastered', {}) || {};
        Object.keys(mastered).forEach(function (bk) {
            var bank = bk.split('|')[0];
            (mastered[bk] || []).forEach(function (w) {
                var id = srsId(bank, w);
                if (!srs[id]) {
                    srs[id] = { bank: bank, w: w, p: '', m: '', e: '', et: '', ef: 2.6, interval: 21, reps: 3, lapses: 0, due: addDays(today, 21), last: today };
                    changed = true;
                }
            });
        });
        var groups = Store.get('wordGroups', {}) || {};
        Object.keys(groups).forEach(function (bk) {
            var bank = bk.split('|')[0];
            (groups[bk] || []).forEach(function (snap) {
                if (!snap || !snap.w) return;
                var id = srsId(bank, snap.w);
                if (!srs[id]) {
                    srs[id] = { bank: bank, w: snap.w, p: snap.p || '', m: snap.m || '', e: snap.e || '', et: snap.et || '', ef: 2.5, interval: 1, reps: 1, lapses: 0, due: today, last: today };
                    changed = true;
                } else if (!srs[id].m && snap.m) {
                    srs[id].p = snap.p || ''; srs[id].m = snap.m; srs[id].e = snap.e || ''; srs[id].et = snap.et || '';
                    changed = true;
                }
            });
        });
        if (changed) saveSrs(srs);
        Store.set('wordSrsMigrated', true);
    }

    /* ---------- 词库访问 ---------- */
    function currentBank() {
        var t = $('#wordBankTabs .tab-chip.active');
        var b = t ? t.dataset.bank : 'daily';
        return (b === 'daily' || b === 'cet4' || b === 'custom' || b === 'essay') ? b : 'daily';
    }
    function bankList(bank) {
        if (bank === 'daily') return DATA.DAILY_WORDS || [];
        if (bank === 'cet4') return DATA.CET4_WORDS || [];
        if (bank === 'custom') return Store.get('customWords', []) || [];
        if (bank === 'essay') return Store.get('essayWords', []) || [];
        return [];
    }
    var BANK_LABEL = { daily: '基础词汇', cet4: '四级词汇', custom: '我的词汇本', essay: '作文生词本' };

    // 用词库最新数据补全 SRS 快照（释义/例句以词库为准）
    function enrich(entry) {
        if (entry.m && entry.e) return entry;
        var list = bankList(entry.bank), lw = entry.w.toLowerCase();
        for (var i = 0; i < list.length; i++) {
            if ((list[i].w || '').toLowerCase() === lw) {
                entry.p = entry.p || list[i].p || '';
                entry.m = entry.m || list[i].m || '';
                entry.e = entry.e || list[i].e || '';
                entry.et = entry.et || list[i].et || '';
                entry.def = list[i].def || ''; entry.core = list[i].core || '';
                entry.t = list[i].t || [];
                break;
            }
        }
        return entry;
    }

    /* ---------- 词形拆解（通用前后缀表，仅作记忆提示） ---------- */
    var PREFIXES = [
        ['un', '否定'], ['in', '否定/向内'], ['im', '否定/向内'], ['dis', '否定/分离'],
        ['re', '再次'], ['pre', '在…之前'], ['pro', '向前'], ['anti', '反对'],
        ['inter', '在…之间'], ['trans', '跨越'], ['over', '过度/在上'], ['under', '在下/不足'],
        ['mis', '错误'], ['non', '非'], ['de', '去除/向下'], ['sub', '在下'], ['super', '超级/在上']
    ];
    var SUFFIXES = [
        ['tion', '名词后缀'], ['sion', '名词后缀'], ['ness', '名词后缀'], ['ment', '名词后缀'],
        ['ity', '名词后缀'], ['able', '形容词后缀'], ['ible', '形容词后缀'], ['ful', '充满…的'],
        ['less', '没有…的'], ['ous', '形容词后缀'], ['ive', '形容词后缀'], ['al', '形容词后缀'],
        ['ly', '副词后缀'], ['er', '人/比较级'], ['est', '最高级'], ['ize', '动词后缀'], ['ise', '动词后缀']
    ];
    function affixHint(word) {
        var w = String(word || '').toLowerCase();
        if (w.length < 6 || /[^a-z]/.test(w)) return '';
        var parts = [];
        for (var i = 0; i < PREFIXES.length; i++) {
            var p = PREFIXES[i][0];
            if (w.indexOf(p) === 0 && w.length - p.length >= 3) { parts.push(p + '-（' + PREFIXES[i][1] + '）'); break; }
        }
        for (var j = 0; j < SUFFIXES.length; j++) {
            var s = SUFFIXES[j][0];
            if (w.slice(-s.length) === s && w.length - s.length >= 3) { parts.push('-' + s + '（' + SUFFIXES[j][1] + '）'); break; }
        }
        return parts.length ? '词形拆解：' + parts.join(' + ') : '';
    }

    /* ---------- 发音 ---------- */
    var voice = null;
    function pickVoice() {
        if (!('speechSynthesis' in window)) return;
        var vs = speechSynthesis.getVoices() || [];
        voice = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); })[0] ||
                vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null;
    }
    if ('speechSynthesis' in window) {
        pickVoice();
        if (speechSynthesis.onvoiceschanged !== undefined) speechSynthesis.onvoiceschanged = pickVoice;
    }
    function speak(text, rate) {
        if (!text || !('speechSynthesis' in window)) { toast('当前浏览器不支持朗读'); return; }
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US'; u.rate = rate || 0.88;
        if (voice) u.voice = voice;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
    }

    /* ---------- SM-2 简化调度 ---------- */
    // grade: 0 不认识 / 1 模糊 / 2 认识
    function schedule(entry, grade) {
        var today = todayKey();
        entry.ef = entry.ef || 2.5;
        if (grade === 0) {
            entry.reps = 0; entry.lapses = (entry.lapses || 0) + 1;
            entry.ef = Math.max(1.3, entry.ef - 0.2);
            entry.interval = 1; entry.due = addDays(today, 1);
        } else if (grade === 1) {
            entry.ef = Math.max(1.3, entry.ef - 0.15);
            entry.interval = Math.max(1, Math.round((entry.interval || 1) * 1.2));
            if (!entry.reps) entry.interval = 1;
            entry.reps = (entry.reps || 0) + 1;
            entry.due = addDays(today, entry.interval);
        } else {
            entry.ef = Math.min(2.8, entry.ef + 0.05);
            entry.reps = (entry.reps || 0) + 1;
            if (entry.reps === 1) entry.interval = 1;
            else if (entry.reps === 2) entry.interval = 3;
            else entry.interval = Math.max(4, Math.round((entry.interval || 3) * entry.ef));
            entry.due = addDays(today, entry.interval);
        }
        entry.last = today;
        return entry;
    }

    /* ---------- 每日统计与打卡 ---------- */
    function bumpDaily(field, correct) {
        var daily = loadDaily(), t = todayKey();
        var d = daily[t] || { new: 0, review: 0, correct: 0, total: 0 };
        d[field] = (d[field] || 0) + 1;
        d.total = (d.total || 0) + 1;
        if (correct) d.correct = (d.correct || 0) + 1;
        daily[t] = d;
        Store.set(DAILY_KEY, daily);
        return d;
    }
    function streakDays() {
        var daily = loadDaily();
        var set = {};
        Object.keys(daily).forEach(function (k) { if (daily[k] && daily[k].total > 0) set[k] = 1; });
        (Store.get('visit_log', []) || []).forEach(function (k) { set[k] = 1; });
        var s = 0, cur = todayKey();
        if (!set[cur]) cur = addDays(cur, -1);
        while (set[cur]) { s++; cur = addDays(cur, -1); }
        return s;
    }

    /* ---------- 会话状态 ---------- */
    var session = null; // {queue:[{entry,isNew}], pos, mode, done, correct, total}
    var learnMode = 'learn'; // learn | spell | listen

    function goal() { var g = Store.get(GOAL_KEY, 20); return [10, 20, 30].indexOf(g) >= 0 ? g : 20; }

    function dueEntries() {
        var srs = loadSrs(), today = todayKey(), out = [];
        Object.keys(srs).forEach(function (id) {
            var e = srs[id];
            if (e && e.due && e.due <= today) out.push(enrich(e));
        });
        out.sort(function (a, b) { return a.due < b.due ? -1 : 1; });
        return out;
    }
    function newEntries(bank, limit) {
        var srs = loadSrs(), list = bankList(bank), out = [];
        // 从旧浏览进度附近开始取新词，衔接已有学习位置
        var prog = Store.get('wordProgress', {}) || {};
        var cat = ($('#wordCatTabs .word-cat-chip.active') || {}).dataset;
        var startKey = bank === 'daily' ? 'daily|' + (cat ? cat.cat : 'op') : bank;
        var start = (typeof prog[startKey] === 'number') ? prog[startKey] : 0;
        var ordered = list.slice(start).concat(list.slice(0, start));
        if (bank === 'daily' && cat) ordered = ordered.filter(function (w) { return w.cat === cat.cat; });
        for (var i = 0; i < ordered.length && out.length < limit; i++) {
            var w = ordered[i];
            if (!w || !w.w || srs[srsId(bank, w.w)]) continue;
            out.push({ bank: bank, w: w.w, p: w.p || '', m: w.m || '', e: w.e || '', et: w.et || '', def: w.def || '', core: w.core || '', t: w.t || [], ef: 2.5, interval: 0, reps: 0, lapses: 0, due: todayKey(), last: '' });
        }
        return out;
    }

    /* ---------- 仪表盘渲染 ---------- */
    function renderDashboard() {
        var box = $('#wlDashboard');
        if (!box) return;
        var daily = loadDaily()[todayKey()] || { new: 0, review: 0, correct: 0, total: 0 };
        var due = dueEntries().length;
        var g = goal();
        var doneToday = daily.total || 0;
        var target = Math.max(g, doneToday + due);
        var pct = target ? Math.min(1, doneToday / target) : 0;
        var circ = 2 * Math.PI * 26;
        var ring = $('#wlRingFill');
        if (ring) {
            ring.style.strokeDasharray = circ.toFixed(1);
            ring.style.strokeDashoffset = (circ * (1 - pct)).toFixed(1);
        }
        var set = function (id, v) { var el = $(id); if (el) el.textContent = v; };
        set('#wlRingNum', doneToday);
        set('#wlDueNum', due);
        set('#wlNewNum', daily.new || 0);
        set('#wlReviewNum', daily.review || 0);
        set('#wlStreakNum', streakDays());
        set('#wlGoalLabel', '每日新词 ' + g);
        var btn = $('#wlStartBtn');
        if (btn && !session) {
            btn.textContent = due > 0 ? ('开始今日学习 · 待复习 ' + due) : '开始今日学习';
        }
    }

    /* ---------- 会话流程 ---------- */
    function startSession() {
        migrate();
        var bank = currentBank();
        var due = dueEntries().slice(0, 60).map(function (e) { return { entry: e, isNew: false }; });
        var fresh = newEntries(bank, goal()).map(function (e) { return { entry: e, isNew: true }; });
        var queue = due.concat(fresh);
        if (!queue.length) { toast('这个词库已经学完啦，换个词库试试'); return; }
        session = { queue: queue, pos: 0, done: 0, correct: 0, total: queue.length, bank: bank };
        $('#wlSession').style.display = 'block';
        var body = $('.word-study-body'), bottom = $('.word-bottom-actions');
        if (body) body.style.display = 'none';
        if (bottom) bottom.style.display = 'none';
        renderCard(true);
        renderDashboard();
    }
    function endSession(finished) {
        session = null;
        $('#wlSession').style.display = 'none';
        var body = $('.word-study-body'), bottom = $('.word-bottom-actions');
        if (body) body.style.display = '';
        if (bottom) bottom.style.display = '';
        if (finished) toast('今日学习完成，明天记得回来复习');
        renderDashboard();
    }

    function posOf(entry) {
        var m = entry.m || '';
        var hit = m.match(/^(adv|adj|n|v|vt|vi|prep|conj|pron|num|art|int)\./i);
        if (hit) return hit[1].toLowerCase() + '.';
        if (entry.t && entry.t.length) return entry.t[0];
        return '';
    }

    function cardHTML(item, revealed) {
        var e = item.entry;
        var pos = posOf(e);
        var affix = affixHint(e.w);
        var head = '';
        if (learnMode === 'spell' && !revealed) {
            head = '<div class="wl-card-meaning-big">' + esc(e.m || '') + '</div>' +
                (e.p ? '<div class="wl-phon">' + esc(e.p) + '</div>' : '') +
                '<div class="wl-spell-row"><input id="wlSpellInput" class="wl-spell-input" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="拼写这个单词…" aria-label="拼写单词">' +
                '<button class="wl-mini-btn" id="wlSpellCheck">检查</button></div>' +
                '<div class="wl-spell-feedback" id="wlSpellFeedback"></div>';
        } else if (learnMode === 'listen' && !revealed) {
            head = '<button class="wl-listen-btn" id="wlListenPlay" aria-label="播放发音"><span class="material-symbols-outlined">volume_up</span></button>' +
                '<div class="wl-listen-tip">听发音，选出正确释义</div>' +
                '<div class="wl-options" id="wlOptions"></div>';
        } else {
            head = '<div class="wl-word">' + esc(e.w) + '</div>' +
                '<div class="wl-phon-row">' + (pos ? '<span class="wl-pos">' + esc(pos) + '</span>' : '') +
                (e.p ? '<span class="wl-phon">' + esc(e.p) + '</span>' : '') +
                '<button class="wl-speak" id="wlSpeakWord" aria-label="朗读单词"><span class="material-symbols-outlined">volume_up</span></button></div>';
        }
        var detail = '';
        if (revealed) {
            detail = '<div class="wl-detail">' +
                (learnMode !== 'learn' ? '<div class="wl-word wl-word--small">' + esc(e.w) + (e.p ? ' <span class="wl-phon">' + esc(e.p) + '</span>' : '') +
                    ' <button class="wl-speak" id="wlSpeakWord" aria-label="朗读单词"><span class="material-symbols-outlined">volume_up</span></button></div>' : '') +
                '<div class="wl-meaning">' + esc(e.m || '') + '</div>' +
                (e.def ? '<div class="wl-def">' + esc(e.def) + '</div>' : '') +
                (e.core ? '<div class="wl-core">' + esc(e.core) + '</div>' : '') +
                (affix ? '<div class="wl-affix">' + esc(affix) + '</div>' : '') +
                (e.e ? '<div class="wl-example"><div class="wl-example-head"><span>例句</span>' +
                    '<button class="wl-speak wl-speak--sm" id="wlSpeakExample" aria-label="朗读例句"><span class="material-symbols-outlined">play_arrow</span></button></div>' +
                    '<p class="wl-example-en">' + esc(e.e) + '</p>' +
                    (e.et ? '<p class="wl-example-cn">' + esc(e.et) + '</p>' : '') + '</div>' : '') +
                '</div>' +
                '<div class="wl-grades">' +
                '<button class="wl-grade wl-grade--bad" data-grade="0">不认识</button>' +
                '<button class="wl-grade wl-grade--mid" data-grade="1">模糊</button>' +
                '<button class="wl-grade wl-grade--good" data-grade="2">认识</button>' +
                '</div>';
        } else if (learnMode === 'learn') {
            detail = '<button class="wl-reveal" id="wlRevealBtn">显示释义</button>' +
                '<div class="wl-recall-tip">先在心里想一想它的意思，再揭晓</div>';
        }
        return '<div class="wl-card-meta"><span class="wl-tag">' + esc(BANK_LABEL[e.bank] || e.bank) + '</span>' +
            '<span class="wl-tag ' + (item.isNew ? 'wl-tag--new' : 'wl-tag--review') + '">' + (item.isNew ? '新词' : '复习') + '</span></div>' +
            head + detail;
    }

    function animateCard() {
        var card = $('#wlCard');
        if (!card) return;
        if (window.anime && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            window.anime.remove(card);
            window.anime({ targets: card, opacity: [0, 1], translateX: [26, 0], duration: 340, easing: 'easeOutCubic' });
        }
    }

    function renderCard(first) {
        if (!session) return;
        if (session.pos >= session.queue.length) { finishSession(); return; }
        var item = session.queue[session.pos];
        var card = $('#wlCard');
        card.innerHTML = cardHTML(item, false);
        $('#wlSessionProgress').textContent = (session.done + 1) + ' / ' + session.total;
        var bar = $('#wlSessionBarFill');
        if (bar) bar.style.width = Math.round(session.done / session.total * 100) + '%';
        bindCard(item, false);
        animateCard();
        if (learnMode === 'listen') { buildOptions(item); speak(item.entry.w); }
        if (learnMode === 'spell') { var inp = $('#wlSpellInput'); if (inp && !first) inp.focus(); }
    }

    function reveal(item) {
        var card = $('#wlCard');
        card.innerHTML = cardHTML(item, true);
        bindCard(item, true);
        if (window.anime && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            window.anime({ targets: card.querySelectorAll('.wl-detail > *, .wl-grades'), opacity: [0, 1], translateY: [10, 0], duration: 320, delay: window.anime.stagger(40), easing: 'easeOutCubic' });
        }
    }

    function buildOptions(item) {
        var box = $('#wlOptions');
        if (!box) return;
        var pool = bankList(item.entry.bank).filter(function (w) { return w.m && w.w.toLowerCase() !== item.entry.w.toLowerCase(); });
        var opts = [{ m: item.entry.m, ok: true }];
        var guard = 0;
        while (opts.length < 4 && pool.length && guard++ < 200) {
            var cand = pool[Math.floor(Math.random() * pool.length)];
            if (!opts.some(function (o) { return o.m === cand.m; })) opts.push({ m: cand.m, ok: false });
        }
        opts.sort(function () { return Math.random() - 0.5; });
        box.innerHTML = opts.map(function (o, i) {
            return '<button class="wl-option" data-ok="' + (o.ok ? '1' : '0') + '">' + esc(o.m) + '</button>';
        }).join('');
        $$('.wl-option', box).forEach(function (btn) {
            btn.addEventListener('click', function () {
                var ok = btn.dataset.ok === '1';
                btn.classList.add(ok ? 'right' : 'wrong');
                if (!ok) {
                    var right = box.querySelector('[data-ok="1"]');
                    if (right) right.classList.add('right');
                }
                setTimeout(function () { reveal(item); }, ok ? 420 : 900);
            });
        });
    }

    function bindCard(item, revealed) {
        var speakWord = $('#wlSpeakWord');
        if (speakWord) speakWord.addEventListener('click', function () { speak(item.entry.w); });
        var speakEx = $('#wlSpeakExample');
        if (speakEx) speakEx.addEventListener('click', function () { speak(item.entry.e, 0.92); });
        var revealBtn = $('#wlRevealBtn');
        if (revealBtn) revealBtn.addEventListener('click', function () { reveal(item); });
        var listenPlay = $('#wlListenPlay');
        if (listenPlay) listenPlay.addEventListener('click', function () { speak(item.entry.w); });
        var spellCheck = $('#wlSpellCheck');
        if (spellCheck) {
            var doCheck = function () {
                var inp = $('#wlSpellInput'), fb = $('#wlSpellFeedback');
                var val = (inp.value || '').trim().toLowerCase();
                var ok = val === item.entry.w.toLowerCase();
                fb.textContent = ok ? '拼对了！' : ('正确拼写：' + item.entry.w);
                fb.className = 'wl-spell-feedback ' + (ok ? 'right' : 'wrong');
                setTimeout(function () { reveal(item); }, ok ? 500 : 1100);
            };
            spellCheck.addEventListener('click', doCheck);
            $('#wlSpellInput').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') doCheck(); });
        }
        $$('.wl-grade').forEach(function (btn) {
            btn.addEventListener('click', function () { grade(item, Number(btn.dataset.grade)); });
        });
    }

    function grade(item, g) {
        var srs = loadSrs();
        var entry = schedule(item.entry, g);
        srs[srsId(entry.bank, entry.w)] = {
            bank: entry.bank, w: entry.w, p: entry.p || '', m: entry.m || '', e: entry.e || '', et: entry.et || '',
            ef: entry.ef, interval: entry.interval, reps: entry.reps, lapses: entry.lapses, due: entry.due, last: entry.last
        };
        saveSrs(srs);
        bumpDaily(item.isNew ? 'new' : 'review', g === 2);
        session.done++;
        if (g === 2) session.correct++;
        session.pos++;
        if (g === 0) {
            // 本轮内再出现一次（间隔几张），强化记忆；不重复计数
            var again = { entry: entry, isNew: false, requeue: true };
            var at = Math.min(session.queue.length, session.pos + 3);
            session.queue.splice(at, 0, again);
            session.total++;
        }
        renderDashboard();
        renderCard(false);
    }

    function finishSession() {
        var acc = session.done ? Math.round(session.correct / session.done * 100) : 0;
        var card = $('#wlCard');
        card.innerHTML = '<div class="wl-finish">' +
            '<span class="material-symbols-outlined wl-finish-icon">celebration</span>' +
            '<h3>本轮完成</h3>' +
            '<p>共 ' + session.done + ' 次作答 · 认识率 ' + acc + '% · 连续打卡 ' + streakDays() + ' 天</p>' +
            '<p class="wl-finish-sub">不认识的词明天会再来找你，模糊的也会按记忆曲线安排复习。</p>' +
            '<button class="wl-reveal" id="wlFinishBtn">回到单词页</button></div>';
        $('#wlSessionProgress').textContent = session.total + ' / ' + session.total;
        var bar = $('#wlSessionBarFill');
        if (bar) bar.style.width = '100%';
        var btn = $('#wlFinishBtn');
        if (btn) btn.addEventListener('click', function () { endSession(true); });
        session = { queue: [], pos: 0, done: session.done, correct: session.correct, total: session.total, finished: true };
        renderDashboard();
    }

    /* ---------- 初始化 ---------- */
    function init() {
        migrate();
        renderDashboard();
        var startBtn = $('#wlStartBtn');
        if (startBtn) startBtn.addEventListener('click', startSession);
        var quitBtn = $('#wlQuitBtn');
        if (quitBtn) quitBtn.addEventListener('click', function () { endSession(false); });
        $$('#wlModeTabs .wl-mode-chip').forEach(function (chip) {
            chip.addEventListener('click', function () {
                $$('#wlModeTabs .wl-mode-chip').forEach(function (c) { c.classList.remove('active'); });
                chip.classList.add('active');
                learnMode = chip.dataset.mode;
                if (session && !session.finished) renderCard(false);
            });
        });
        $$('#wlGoalTabs .wl-goal-chip').forEach(function (chip) {
            chip.classList.toggle('active', Number(chip.dataset.goal) === goal());
            chip.addEventListener('click', function () {
                Store.set(GOAL_KEY, Number(chip.dataset.goal));
                $$('#wlGoalTabs .wl-goal-chip').forEach(function (c) { c.classList.toggle('active', c === chip); });
                renderDashboard();
            });
        });
        // 切换词库/分类时退出会话并刷新仪表盘
        $$('#wordBankTabs .tab-chip, #wordCatTabs .word-cat-chip').forEach(function (chip) {
            chip.addEventListener('click', function () {
                if (session) endSession(false);
                setTimeout(renderDashboard, 30);
            });
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    window.WordLearn = { startSession: startSession, renderDashboard: renderDashboard };
})();
