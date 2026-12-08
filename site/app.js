/* Blinded pairwise route evaluation. Static page: answers are kept in this browser
 * (localStorage) and leave it only when the participant downloads the result file.
 * Everybody uses the same link. A new participant gets a random identifier and one of the
 * prepared item orders at random, so the number of participants need not be known. */
(function () {
  "use strict";

  const STORAGE_PREFIX = "tbam-route-pairs-2";
  const RESULT_SCHEMA = "tbam.route_pairs_result.v3";
  const PLAY_INTERVAL_MS = 280;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const STR = {
    zh: {
      langButton: "English",
      title: "团队路线评判",
      loading: "正在加载…",
      errorTitle: "无法开始",
      errLoad: "数据加载失败，请刷新页面重试。",
      previewBanner: "预览版 · 不用于正式收集",
      startTitle: "比较两条团队路线",
      startLead: "每道题给出同一张地图上的两条匿名团队路线。请根据同一条任务指令，判断哪一条整体更好。页面不显示路线是怎么生成的。",
      factItems: "共 {n} 道题，每道题只做一次选择。",
      factTime: "全部完成大约需要 {lo} 到 {hi} 分钟，可以分多次做。",
      factResume: "进度保存在当前浏览器里；请始终用同一台设备、同一个浏览器打开这个页面。",
      nameLabel: "化名",
      nameHint: "不要使用真实姓名、邮箱或学号。",
      noticeTitle: "参与说明",
      notice: [
        "本次是小规模的内部匿名路线评判，不是公开招募。你的选择和每题用时会在去除直接身份信息后与其他评判者的结果汇总，用于研究分析，并可能以匿名汇总的形式写入论文。请只使用不含真实姓名、邮箱、学号等身份信息的化名。",
        "网页只在当前浏览器中保存你的选择、用时、化名和进度；网站本身不接收这些结果（GitHub Pages 会出于安全目的记录访问者的 IP 地址）。完成后需要你自己下载结果文件并交给研究负责人。清除本站的浏览器数据会删除尚未导出的进度，建议中途也下载备份。",
        "参与完全自愿，你可以随时停止；如果不交回结果文件，网页不会自动提交任何作答。提交后仍可以回到之前的题目修改选择，结果文件只保留每道题最后一次提交的选择。",
        "勾选下面的选项表示你已阅读并理解以上说明，自愿参加，并同意把你交回的匿名结果用于汇总研究和论文分析。",
      ],
      consent: "我已阅读以上说明，自愿参加，并确认化名不含身份信息。",
      continue: "继续",
      savedTitle: "这个浏览器里已有的进度",
      savedRow: "{name}：已完成 {done} / {total} 题",
      resumeGo: "继续作答",
      removeLink: "删除",
      removeConfirm: "确定要删除“{name}”在这个浏览器里保存的进度吗？此操作不能撤销。",
      newTitle: "新的参与者",
      restore: "从备份文件恢复进度",
      errName: "请填写至少 2 个字符的化名。",
      errNameTaken: "这个浏览器里已有同名的进度。如果是你本人，请点上面的“继续作答”；如果你是另一个人，请换一个化名。",
      errConsent: "请先阅读说明并勾选同意。",
      guideTitle: "开始之前",
      guideReadTitle: "图上有什么",
      guideRead: [
        "三名队员从白色方块（起点）一起出发，都要到达黄色星形（目标）。",
        "每条路线画在两张图上：左图是高程（蓝色低，浅色高），右图是掩体（浅色为暴露，深绿色为隐蔽）。两张图画的是同一条路线。",
        "彩色线是每名队员走过的路径。几名队员走在同一格时，线会并排画出。",
        "右图上带数字的圆点表示各队员在几个时刻的位置。两条路线用的是相同的时刻，所以相同的数字就是同一步。已经到达目标的队员不再标出。",
        "图下方的滑块可以逐步查看：拖动滑块或点“播放”，两条路线会同步显示这一步每名队员的位置。点“完整路线”回到总览。",
      ],
      guideJudgeTitle: "怎么判断",
      guideJudge: "每道题只问一个问题：按照下面这条任务指令，路线 A 和路线 B 哪一条整体更好？如果两条整体相当，选“平局”。A 和 B 只是匿名的位置，请不要猜测路线是怎么生成的，也不需要分项打分。",
      guideGo: "先做一道练习题",
      practiceBadge: "练习题 · 不计入结果",
      practiceDone: "练习结束。下面开始正式评判。",
      directiveLabel: "任务指令",
      routeA: "路线 A",
      routeB: "路线 B",
      play: "▶ 播放",
      pause: "❚❚ 暂停",
      fullRoute: "完整路线",
      stepFull: "当前显示：完整路线",
      stepAt: "第 {t} 步 / 共 {T} 步",
      marksNote: "时间标记 {labels} 对应第 {times} 步，两条路线相同。",
      question: "按照任务指令，哪条路线整体更好？",
      chooseA: "路线 A 更好",
      chooseTie: "平局",
      chooseB: "路线 B 更好",
      submit: "提交，进入下一题",
      prev: "← 上一题",
      keysHint: "快捷键：1 = A，2 = 平局，3 = B，回车 = 提交，空格 = 播放/暂停，← → = 逐步",
      needChoice: "请先选择 A、平局或 B。",
      count: "第 {k} / {n} 题",
      backup: "下载备份",
      doneTitle: "全部完成，谢谢！",
      doneText: "你已完成全部 {n} 道题。",
      download: "下载结果文件",
      doneSend: "请把下载的 JSON 文件发给研究负责人。文件里只有化名、一个随机编号、每题的选择和用时。",
      review: "回去查看或修改",
      backHome: "回到起始页（换一位参与者）",
      saveFailed: "浏览器保存失败，请下载备份后联系研究负责人。",
      restored: "已从备份恢复“{name}”：已完成 {done} / {total} 题。请点“继续作答”。",
      restoreOlder: "这个浏览器里“{name}”的进度不比备份文件少，没有覆盖。",
      restoreBad: "这个文件不是本次评判的备份。",
      legendAgent: "队员 {i}",
      legendStart: "起点",
      legendGoal: "目标",
      legendMark: "时间标记（右图）",
      elevation: "高程",
      cover: "掩体",
      low: "0 低",
      high: "5 高",
      exposed: "0 暴露",
      concealed: "1 隐蔽",
    },
    en: {
      langButton: "中文",
      title: "Team Route Evaluation",
      loading: "Loading…",
      errorTitle: "Cannot start",
      errLoad: "The data could not be loaded. Please reload the page.",
      previewBanner: "Preview · not for data collection",
      startTitle: "Compare two team routes",
      startLead: "Each item shows two anonymous team routes on the same map. Using the same task instruction, judge which route is better overall. The page does not show how the routes were produced.",
      factItems: "{n} items, one choice per item.",
      factTime: "The whole set takes about {lo}–{hi} minutes and can be done in several sessions.",
      factResume: "Progress is saved in this browser; always open this page on the same device and browser.",
      nameLabel: "Pseudonym",
      nameHint: "Do not use your real name, email address, or ID number.",
      noticeTitle: "Participation notice",
      notice: [
        "This is a small internal anonymous route evaluation, not public recruitment. After direct identifiers are excluded, your choices and response times will be combined with other evaluators' results for research analysis and may be reported in a paper only in anonymous, aggregate form. Use only a pseudonym that contains no real name, email address, ID number, or other identifying information.",
        "The page stores your choices, response times, pseudonym, and progress only in this browser; the site itself does not receive them (GitHub Pages records visitors' IP addresses for security purposes). When finished, you download the result file yourself and send it to the study coordinator. Clearing this site's browser data deletes progress that has not been exported, so downloading a backup along the way is recommended.",
        "Participation is voluntary and you may stop at any time; if you do not return the result file, the page does not transmit any response. After submitting you may go back to earlier items and change your choice; the result file keeps only the last submitted choice for each item.",
        "By ticking the box below you confirm that you have read and understood this notice, that you volunteer to participate, and that the anonymous results you return may be used for aggregate research and paper analysis.",
      ],
      consent: "I have read the notice, volunteer to participate, and confirm that my pseudonym contains no identifying information.",
      continue: "Continue",
      savedTitle: "Progress saved in this browser",
      savedRow: "{name}: {done} of {total} items done",
      resumeGo: "Continue",
      removeLink: "Remove",
      removeConfirm: "Remove the progress of “{name}” saved in this browser? This cannot be undone.",
      newTitle: "New participant",
      restore: "Restore progress from a backup file",
      errName: "Please enter a pseudonym of at least 2 characters.",
      errNameTaken: "This browser already has progress under this pseudonym. If it is yours, press “Continue” above; if you are someone else, choose a different pseudonym.",
      errConsent: "Please read the notice and tick the box first.",
      guideTitle: "Before you begin",
      guideReadTitle: "What the figures show",
      guideRead: [
        "Three agents start together at the white square (start) and must all reach the yellow star (goal).",
        "Each route is drawn on two maps: elevation on the left (blue is low, pale is high) and cover on the right (pale is exposed, dark green is concealed). Both maps show the same route.",
        "Coloured lines are the agents' paths. When several agents walk on the same cells, their lines are drawn side by side.",
        "On the right map, numbered dots show where each agent is at a few time steps. Both routes use the same time steps, so equal numbers mean the same step. An agent that has already reached the goal is not marked again.",
        "Use the slider below the maps to step through time: drag it or press Play, and both routes show every agent's position at that step. Press “Full route” to return to the overview.",
      ],
      guideJudgeTitle: "How to judge",
      guideJudge: "Each item asks one question: following the task instruction below, which route is better overall, Route A or Route B? If they are equally good overall, choose Tie. A and B are anonymous positions; please do not guess how the routes were produced, and do not score separate aspects.",
      guideGo: "Try a practice item first",
      practiceBadge: "Practice item · not recorded",
      practiceDone: "Practice finished. The evaluation starts now.",
      directiveLabel: "Task instruction",
      routeA: "Route A",
      routeB: "Route B",
      play: "▶ Play",
      pause: "❚❚ Pause",
      fullRoute: "Full route",
      stepFull: "Showing: full route",
      stepAt: "Step {t} of {T}",
      marksNote: "Time marks {labels} are steps {times}, the same for both routes.",
      question: "Following the task instruction, which route is better overall?",
      chooseA: "Route A is better",
      chooseTie: "Tie",
      chooseB: "Route B is better",
      submit: "Submit and go to the next item",
      prev: "← Previous",
      keysHint: "Keys: 1 = A, 2 = Tie, 3 = B, Enter = submit, Space = play/pause, ← → = step",
      needChoice: "Please choose A, Tie, or B first.",
      count: "Item {k} of {n}",
      backup: "Download backup",
      doneTitle: "All done, thank you!",
      doneText: "You have completed all {n} items.",
      download: "Download the result file",
      doneSend: "Please send the downloaded JSON file to the study coordinator. It contains only your pseudonym, a random identifier, your choice for each item, and response times.",
      review: "Go back to review or change answers",
      backHome: "Back to the start page (another participant)",
      saveFailed: "Saving in this browser failed. Please download a backup and contact the study coordinator.",
      restored: "Restored “{name}” from the backup: {done} of {total} items done. Press “Continue”.",
      restoreOlder: "The progress of “{name}” in this browser is not behind the backup file; nothing was replaced.",
      restoreBad: "This file is not a backup of this evaluation.",
      legendAgent: "agent {i}",
      legendStart: "start",
      legendGoal: "goal",
      legendMark: "time mark (right map)",
      elevation: "Elevation",
      cover: "Cover",
      low: "0 low",
      high: "5 high",
      exposed: "0 exposed",
      concealed: "1 concealed",
    },
  };

  const state = {
    lang: "zh",
    study: null,
    data: null,
    total: 0,
    order: [],
    store: null,
    cursor: 0,
    practice: false,
    item: null,
    view: { mode: "full" },
    steps: 0,
    playTimer: null,
    activeSeconds: 0,
    stepViewUsed: false,
    playCount: 0,
    openedAt: 0,
  };

  function t(key, values = {}) {
    let text = STR[state.lang][key];
    if (typeof text !== "string") return key;
    for (const [name, value] of Object.entries(values)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
    return text;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function toast(message, isError = false) {
    const element = document.createElement("div");
    element.className = `toast${isError ? " error" : ""}`;
    element.textContent = message;
    $("#toast-region").append(element);
    window.setTimeout(() => element.remove(), 4200);
  }

  function showView(name) {
    $$(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${name}`));
    if (name !== "rate") stopPlay();
    window.scrollTo({ top: 0 });
  }

  /* ---------- storage ---------- */
  // One record per participant, so that several people can use the same browser.

  function keyPrefix() {
    return `${STORAGE_PREFIX}:${state.study.study_id}:p:`;
  }

  function validStore(store) {
    return Boolean(
      store &&
      store.study_id === state.study.study_id &&
      typeof store.participant_id === "string" &&
      /^[0-9a-f]{12}$/.test(store.participant_id) &&
      Number.isInteger(store.order_index) &&
      store.order_index >= 0 &&
      store.order_index < state.study.orders.length &&
      typeof store.name === "string" &&
      store.judgments &&
      typeof store.judgments === "object"
    );
  }

  function listStores() {
    const stores = [];
    try {
      const prefix = keyPrefix();
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (!key || !key.startsWith(prefix)) continue;
        try {
          const store = JSON.parse(window.localStorage.getItem(key));
          if (validStore(store) && key === prefix + store.participant_id) stores.push(store);
        } catch (error) {
          // an unreadable record is skipped
        }
      }
    } catch (error) {
      // storage is not available: no saved progress
    }
    stores.sort((a, b) => String(a.created_utc).localeCompare(String(b.created_utc)));
    return stores;
  }

  function writeStore(store) {
    try {
      window.localStorage.setItem(keyPrefix() + store.participant_id, JSON.stringify(store));
      return true;
    } catch (error) {
      toast(t("saveFailed"), true);
      return false;
    }
  }

  function saveStore() {
    return writeStore(state.store);
  }

  function answeredCount(store) {
    return state.study.item_ids.filter((id) => store.judgments[id]).length;
  }

  function activate(store) {
    state.store = store;
    state.order = state.study.orders[store.order_index].map((position) => state.study.item_ids[position]);
  }

  function randomInt(limit) {
    const source = window.crypto;
    if (source && source.getRandomValues) {
      const buffer = new Uint32Array(1);
      const ceiling = Math.floor(0x100000000 / limit) * limit;
      do {
        source.getRandomValues(buffer);
      } while (buffer[0] >= ceiling);
      return buffer[0] % limit;
    }
    return Math.floor(Math.random() * limit);
  }

  function randomId() {
    let id = "";
    for (let index = 0; index < 12; index += 1) id += randomInt(16).toString(16);
    return id;
  }

  // A new participant gets one of the prepared orders at random. An order already used in
  // this browser is avoided while unused ones remain.
  function drawOrderIndex() {
    const count = state.study.orders.length;
    const used = new Set(listStores().map((store) => store.order_index));
    let index = randomInt(count);
    while (used.size < count && used.has(index)) index = randomInt(count);
    return index;
  }

  function doneCount() {
    if (!state.store) return 0;
    return state.order.filter((id) => state.store.judgments[id]).length;
  }

  function firstOpenIndex(from = 0) {
    const total = state.order.length;
    for (let offset = 0; offset < total; offset += 1) {
      const index = (from + offset) % total;
      if (!state.store.judgments[state.order[index]]) return index;
    }
    return -1;
  }

  /* ---------- text ---------- */

  function applyStrings() {
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    document.title = t("title");
    $$("[data-i18n]").forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });
    $("#btn-lang").textContent = t("langButton");
    const notice = $("#notice-text");
    notice.replaceChildren(...STR[state.lang].notice.map((paragraph) => {
      const p = document.createElement("p");
      p.textContent = paragraph;
      return p;
    }));
    $("#guide-read").replaceChildren(...STR[state.lang].guideRead.map((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      return li;
    }));
    if (state.study) {
      const directive = state.study.directive[state.lang];
      $("#start-directive").textContent = directive;
      $("#guide-directive").textContent = directive;
      $("#rate-directive").textContent = directive;
      $("#fact-items").textContent = t("factItems", { n: state.total });
      // 11 to 19 seconds per item, rounded to five minutes
      const fiveMinutes = (seconds) => Math.max(5, 5 * Math.round((state.total * seconds) / 300));
      $("#fact-time").textContent = t("factTime", { lo: fiveMinutes(11), hi: fiveMinutes(19) });
      updateWho();
      updateSavedList();
      buildLegend();
    }
    if (state.item) {
      updateRateHeader();
      updatePlayback();
      render();
    }
    if ($("#view-done").classList.contains("active")) {
      $("#done-text").textContent = t("doneText", { n: state.order.length });
    }
  }

  function updateWho() {
    const who = $("#who");
    const parts = [];
    if (state.study && state.study.build !== "final") parts.push(t("previewBanner"));
    if (state.store && state.store.name) parts.push(state.store.name);
    who.textContent = parts.join(" · ");
    who.classList.toggle("hidden", parts.length === 0);
    $("#btn-backup").classList.toggle("hidden", !(state.store && doneCount() > 0));
  }

  // The start page lists everybody who has progress in this browser and always keeps the
  // form for a new participant.
  function updateSavedList() {
    const stores = state.study ? listStores() : [];
    $("#resume-box").classList.toggle("hidden", stores.length === 0);
    $("#new-title").classList.toggle("hidden", stores.length === 0);
    $("#saved-list").replaceChildren(...stores.map((store) => {
      const row = document.createElement("li");
      const text = document.createElement("span");
      text.textContent = t("savedRow", { name: store.name, done: answeredCount(store), total: state.total });
      const go = document.createElement("button");
      go.type = "button";
      go.className = "primary";
      go.textContent = t("resumeGo");
      go.addEventListener("click", () => resume(store.participant_id));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "link-button small";
      remove.textContent = t("removeLink");
      remove.addEventListener("click", () => removeParticipant(store.participant_id));
      row.append(text, go, remove);
      return row;
    }));
  }

  function svgIcon(markup) {
    const wrapper = document.createElement("span");
    wrapper.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">${markup}</svg>`;
    return wrapper.firstChild;
  }

  function buildLegend() {
    const legend = $("#legend");
    const entries = [];
    const count = state.item ? state.item.routes.A.positions[0].length : 3;
    for (let agent = 0; agent < count; agent += 1) {
      entries.push([
        `<circle cx="10" cy="10" r="8" fill="${window.RouteRender.AGENT_COLORS[agent]}" stroke="#fff" stroke-width="1.5"/>` +
          `<text x="10" y="14" font-size="11" font-weight="700" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif">${agent + 1}</text>`,
        t("legendAgent", { i: agent + 1 }),
      ]);
    }
    entries.push(['<rect x="3" y="3" width="14" height="14" fill="#fff" stroke="#000" stroke-width="2"/>', t("legendStart")]);
    entries.push(['<polygon points="10,1.5 12.4,7.2 18.6,7.6 13.8,11.6 15.4,17.7 10,14.3 4.6,17.7 6.2,11.6 1.4,7.6 7.6,7.2" fill="#ffcd00" stroke="#101010" stroke-width="1.3"/>', t("legendGoal")]);
    entries.push(['<circle cx="10" cy="10" r="7" fill="#5b6672" stroke="#fff" stroke-width="1.5"/>' +
      '<text x="10" y="13.6" font-size="10" font-weight="700" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif">3</text>', t("legendMark")]);
    legend.replaceChildren(...entries.map(([markup, label]) => {
      const span = document.createElement("span");
      span.append(svgIcon(markup), document.createTextNode(label));
      return span;
    }));
  }

  /* ---------- rating ---------- */

  function resolveItem(raw) {
    const map = typeof raw.map === "string" ? state.data.maps[raw.map] : raw.map;
    return { map, routes: { A: { positions: raw.A }, B: { positions: raw.B } } };
  }

  function canvasLabels() {
    return {
      elevation: t("elevation"),
      cover: t("cover"),
      low: t("low"),
      high: t("high"),
      exposed: t("exposed"),
      concealed: t("concealed"),
    };
  }

  function render() {
    if (!state.item) return;
    const labels = canvasLabels();
    window.RouteRender.draw($("#canvas-a"), state.item, "A", state.view, labels);
    window.RouteRender.draw($("#canvas-b"), state.item, "B", state.view, labels);
  }

  function updateRateHeader() {
    const total = state.order.length;
    if (state.practice) {
      $("#rate-count").textContent = t("practiceBadge");
      $("#rate-bar").style.width = "0%";
    } else {
      $("#rate-count").textContent = t("count", { k: state.cursor + 1, n: total });
      $("#rate-bar").style.width = `${(100 * doneCount()) / total}%`;
    }
    $("#practice-badge").classList.toggle("hidden", !state.practice);
    $("#btn-prev").disabled = state.practice || state.cursor === 0;
    const times = window.RouteRender.markTimes(state.steps);
    $("#marks-note").textContent = t("marksNote", {
      labels: times.length > 1 ? `0–${times.length - 1}` : "0",
      times: times.join(state.lang === "zh" ? "、" : ", "),
    });
  }

  function updatePlayback() {
    const slider = $("#slider");
    slider.max = String(state.steps);
    if (state.view.mode === "step") {
      slider.value = String(state.view.t);
      $("#step-label").textContent = t("stepAt", { t: state.view.t, T: state.steps });
    } else {
      $("#step-label").textContent = t("stepFull");
    }
    $("#btn-play").textContent = state.playTimer ? t("pause") : t("play");
    $("#btn-full").disabled = state.view.mode === "full";
  }

  function setStep(step) {
    const bounded = Math.max(0, Math.min(state.steps, step));
    state.view = { mode: "step", t: bounded };
    state.stepViewUsed = true;
    updatePlayback();
    render();
  }

  function stopPlay() {
    if (state.playTimer) window.clearInterval(state.playTimer);
    state.playTimer = null;
    if (state.item) updatePlayback();
  }

  function showFull() {
    stopPlay();
    state.view = { mode: "full" };
    $("#slider").value = "0";
    updatePlayback();
    render();
  }

  function togglePlay() {
    if (state.playTimer) {
      stopPlay();
      return;
    }
    const start = state.view.mode === "step" && state.view.t < state.steps ? state.view.t : 0;
    setStep(start);
    state.playCount += 1;
    state.playTimer = window.setInterval(() => {
      if (state.view.mode !== "step" || state.view.t >= state.steps) {
        stopPlay();
        return;
      }
      setStep(state.view.t + 1);
    }, PLAY_INTERVAL_MS);
    updatePlayback();
  }

  function setChoice(value) {
    $$('input[name="choice"]').forEach((input) => {
      input.checked = input.value === value;
    });
  }

  function currentChoice() {
    const input = $('input[name="choice"]:checked');
    return input ? input.value : null;
  }

  function presentItem(raw, saved) {
    stopPlay();
    state.item = resolveItem(raw);
    state.steps = window.RouteRender.pairSteps(state.item);
    state.view = { mode: "full" };
    state.activeSeconds = saved ? Number(saved.active_seconds) || 0 : 0;
    state.stepViewUsed = saved ? Boolean(saved.step_view_used) : false;
    state.playCount = saved ? Number(saved.play_count) || 0 : 0;
    state.openedAt = Date.now();
    setChoice(saved ? saved.choice : null);
    $("#slider").value = "0";
    buildLegend();
    updateRateHeader();
    updatePlayback();
    render();
    showView("rate");
  }

  function openItem(index) {
    state.practice = false;
    state.cursor = index;
    state.store.cursor = index;
    saveStore();
    const id = state.order[index];
    presentItem(state.data.items[id], state.store.judgments[id]);
  }

  function openPractice() {
    state.practice = true;
    presentItem(state.data.practice, null);
  }

  function showDone() {
    state.item = null;
    $("#done-text").textContent = t("doneText", { n: state.order.length });
    updateWho();
    showView("done");
  }

  function goNext() {
    const next = firstOpenIndex(state.cursor + 1);
    if (next < 0) showDone();
    else openItem(next);
  }

  function submitChoice(event) {
    event.preventDefault();
    if (Date.now() - state.openedAt < 400) return; // ignore a key press carried over from the previous item
    const choice = currentChoice();
    if (!choice) {
      toast(t("needChoice"), true);
      return;
    }
    if (state.practice) {
      state.store.practice_done = true;
      saveStore();
      toast(t("practiceDone"));
      const next = firstOpenIndex(0);
      if (next < 0) showDone();
      else openItem(next);
      return;
    }
    const id = state.order[state.cursor];
    const previous = state.store.judgments[id];
    const stamp = nowIso();
    state.store.judgments[id] = {
      choice,
      active_seconds: Math.round(state.activeSeconds * 10) / 10,
      first_submitted_utc: previous ? previous.first_submitted_utc : stamp,
      last_submitted_utc: stamp,
      revisions: previous ? previous.revisions + (previous.choice !== choice ? 1 : 0) : 0,
      step_view_used: state.stepViewUsed,
      play_count: state.playCount,
    };
    if (!saveStore()) return;
    updateWho();
    goNext();
  }

  /* ---------- export and restore ---------- */

  function resultPayload() {
    const store = state.store;
    const rows = [];
    state.order.forEach((id, index) => {
      const judgment = store.judgments[id];
      if (judgment) rows.push({ order_index: index, item_id: id, ...judgment });
    });
    return {
      schema_version: RESULT_SCHEMA,
      study_id: state.study.study_id,
      build: state.study.build,
      items_sha256: state.study.items_sha256,
      participant_id: store.participant_id,
      order_index: store.order_index,
      name: store.name,
      language: state.lang,
      created_utc: store.created_utc,
      consent_utc: store.consent_utc,
      practice_done: Boolean(store.practice_done),
      exported_utc: nowIso(),
      item_count: state.order.length,
      completed_count: rows.length,
      complete: rows.length === state.order.length,
      judgments: rows,
    };
  }

  function downloadResults() {
    const payload = resultPayload();
    const safeName = String(payload.name).replace(/[^A-Za-z0-9_\-一-鿿]/g, "_").slice(0, 32) || "rater";
    // the identifier keeps apart two people who happen to choose the same pseudonym
    const fileName = `tbam_route_evaluation_${safeName}_${payload.participant_id.slice(0, 6)}_${payload.completed_count}of${payload.item_count}.json`;
    const blob = new Blob([JSON.stringify(payload, null, 1)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function restoreFromFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result));
        const restoredStore = {
          study_id: payload.study_id,
          participant_id: payload.participant_id,
          order_index: payload.order_index,
          name: String(payload.name || "rater").slice(0, 32),
          created_utc: payload.created_utc || nowIso(),
          consent_utc: payload.consent_utc || nowIso(),
          practice_done: Boolean(payload.practice_done),
          cursor: 0,
          judgments: {},
        };
        if (
          payload.schema_version !== RESULT_SCHEMA ||
          payload.items_sha256 !== state.study.items_sha256 ||
          !Array.isArray(payload.judgments) ||
          !validStore(restoredStore)
        ) {
          throw new Error("mismatch");
        }
        const known = new Set(state.study.item_ids);
        for (const row of payload.judgments) {
          if (!known.has(row.item_id) || !["A", "B", "tie"].includes(row.choice)) continue;
          const { order_index: _ignored, item_id: itemId, ...rest } = row;
          restoredStore.judgments[itemId] = rest;
        }
        // A backup never replaces progress in this browser that is at least as far along.
        const existing = listStores().find((store) => store.participant_id === restoredStore.participant_id);
        if (existing && answeredCount(existing) >= answeredCount(restoredStore)) {
          toast(t("restoreOlder", { name: existing.name }));
          return;
        }
        if (!writeStore(restoredStore)) return;
        updateSavedList();
        toast(t("restored", { name: restoredStore.name, done: answeredCount(restoredStore), total: state.total }));
      } catch (error) {
        toast(t("restoreBad"), true);
      }
    };
    reader.readAsText(file);
  }

  /* ---------- start ---------- */

  function startNew(event) {
    event.preventDefault();
    const name = $("#name-input").value.trim();
    const errorBox = $("#start-error");
    let message = "";
    const taken = listStores().some((store) => store.name.trim().toLowerCase() === name.toLowerCase());
    if ([...name].length < 2) message = t("errName");
    else if (taken) message = t("errNameTaken");
    else if (!$("#consent").checked) message = t("errConsent");
    errorBox.textContent = message;
    errorBox.classList.toggle("hidden", !message);
    if (message) return;
    const stamp = nowIso();
    activate({
      study_id: state.study.study_id,
      participant_id: randomId(),
      order_index: drawOrderIndex(),
      name,
      created_utc: stamp,
      consent_utc: stamp,
      practice_done: false,
      cursor: 0,
      judgments: {},
    });
    if (!saveStore()) return;
    $("#start-form").reset();
    updateWho();
    updateSavedList();
    showView("guide");
  }

  function resume(participantId) {
    const store = listStores().find((entry) => entry.participant_id === participantId);
    if (!store) {
      updateSavedList();
      return;
    }
    activate(store);
    updateWho();
    if (!store.practice_done) {
      showView("guide");
      return;
    }
    const next = firstOpenIndex(Math.min(store.cursor || 0, state.order.length - 1));
    if (next < 0) showDone();
    else openItem(next);
  }

  function removeParticipant(participantId) {
    const store = listStores().find((entry) => entry.participant_id === participantId);
    if (!store || !window.confirm(t("removeConfirm", { name: store.name }))) return;
    try {
      window.localStorage.removeItem(keyPrefix() + participantId);
    } catch (error) {
      // nothing to remove
    }
    if (state.store && state.store.participant_id === participantId) {
      state.store = null;
      state.order = [];
    }
    updateWho();
    updateSavedList();
  }

  function pickLanguage() {
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (fromUrl === "zh" || fromUrl === "en") return fromUrl;
    try {
      const saved = window.localStorage.getItem(`${STORAGE_PREFIX}:lang`);
      if (saved === "zh" || saved === "en") return saved;
    } catch (error) {
      // fall through to the browser language
    }
    return (window.navigator.language || "zh").toLowerCase().startsWith("zh") ? "zh" : "en";
  }

  function toggleLanguage() {
    state.lang = state.lang === "zh" ? "en" : "zh";
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}:lang`, state.lang);
    } catch (error) {
      // the choice simply is not remembered
    }
    applyStrings();
  }

  function bindEvents() {
    $("#btn-lang").addEventListener("click", toggleLanguage);
    $("#btn-backup").addEventListener("click", downloadResults);
    $("#start-form").addEventListener("submit", startNew);
    $("#btn-restore").addEventListener("click", () => $("#restore-file").click());
    $("#restore-file").addEventListener("change", (event) => {
      const file = event.target.files[0];
      if (file) restoreFromFile(file);
      event.target.value = "";
    });
    $("#btn-practice").addEventListener("click", openPractice);
    // After a click the button gives up the focus, so that Enter and Space keep their
    // meaning on this page (submit, play or pause) instead of repeating the click.
    $("#btn-prev").addEventListener("click", (event) => {
      event.currentTarget.blur();
      if (!state.practice && state.cursor > 0) openItem(state.cursor - 1);
    });
    $("#btn-play").addEventListener("click", (event) => {
      event.currentTarget.blur();
      togglePlay();
    });
    $("#btn-full").addEventListener("click", (event) => {
      event.currentTarget.blur();
      showFull();
    });
    $("#slider").addEventListener("input", (event) => {
      stopPlay();
      setStep(Number(event.target.value));
    });
    $("#choice-form").addEventListener("submit", submitChoice);
    $("#btn-download").addEventListener("click", downloadResults);
    $("#btn-review").addEventListener("click", () => openItem(state.order.length - 1));
    // On a shared computer the next person starts from the start page.
    $("#btn-home").addEventListener("click", () => {
      state.store = null;
      state.order = [];
      state.item = null;
      updateWho();
      updateSavedList();
      showView("start");
    });

    document.addEventListener("keydown", (event) => {
      if (!$("#view-rate").classList.contains("active")) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      // Buttons of the top bar keep their normal keyboard behaviour.
      if (event.target.closest && event.target.closest(".topbar")) return;
      if (event.key === "1" || event.key.toLowerCase() === "a") setChoice("A");
      else if (event.key === "2" || event.key.toLowerCase() === "t") setChoice("tie");
      else if (event.key === "3" || event.key.toLowerCase() === "b") setChoice("B");
      else if (event.key === "Enter") $("#choice-form").requestSubmit();
      else if (event.key === " ") togglePlay();
      else if (event.key === "ArrowRight") {
        stopPlay();
        setStep(state.view.mode === "step" ? state.view.t + 1 : 0);
      } else if (event.key === "ArrowLeft") {
        stopPlay();
        setStep(state.view.mode === "step" ? state.view.t - 1 : state.steps);
      } else return;
      event.preventDefault();
    });

    // Time spent on an item counts only while the item is on screen in a visible tab.
    window.setInterval(() => {
      if (state.item && !document.hidden && $("#view-rate").classList.contains("active")) {
        state.activeSeconds += 0.25;
      }
    }, 250);
  }

  async function fetchJson(path) {
    const response = await fetch(path, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response.json();
  }

  async function boot() {
    state.lang = pickLanguage();
    bindEvents();
    applyStrings();
    try {
      const [study, data] = await Promise.all([fetchJson("data/study.json"), fetchJson("data/items.json")]);
      state.study = study;
      state.data = data;
    } catch (error) {
      $("#error-text").textContent = t("errLoad");
      showView("error");
      return;
    }
    if (!Array.isArray(state.study.orders) || !state.study.orders.length || !Array.isArray(state.study.item_ids)) {
      $("#error-text").textContent = t("errLoad");
      showView("error");
      return;
    }
    state.total = state.study.item_ids.length;
    applyStrings();
    showView("start");
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
