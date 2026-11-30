"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const pick = ps => { let r = Math.random() * ps.reduce((a, b) => a + b, 0); for (let i = 0; i < ps.length; i++) { r -= ps[i]; if (r <= 0) return i; } return ps.length - 1; };
const fmt = v => (v * 100).toFixed(1) + "%";

/* Temperature：0.0〜1.5 を「確率のならし具合」に変換して再計算する */
function withTemp(ps, T) {
  const te = T <= 0.05 ? 0.05 : T <= 1 ? T : 1 + (T - 1) * 2.5;
  const w = ps.map(p => Math.pow(p, 1 / te));
  const s = w.reduce((a, b) => a + b, 0);
  return w.map(x => x / s);
}

/* ルーレット演出：候補が順番に光り、最後に確率で決まった1つで止まる */
function spin(btns, ps, done) {
  const n = btns.length, target = pick(ps), steps = 20 + Math.floor(Math.random() * 5);
  const start = (((target - steps) % n) + n) % n;
  let k = 0;
  const tick = () => {
    btns.forEach(b => b.classList.remove("hot"));
    btns[(start + k) % n].classList.add("hot");
    if (k === steps) { setTimeout(() => done(target), 350); return; }
    k++; setTimeout(tick, 55 + k * k * 0.7);
  };
  tick();
}

function rowsHTML(words, ps) {
  return words.map((w, i) => `<button class="cand" data-i="${i}"><span>${w}</span><span class="bar"><i style="width:${ps[i] * 100}%"></i></span><span class="pct">${fmt(ps[i])}</span></button>`).join("");
}

/* ---------- タブ切り替え ---------- */
$$(".tab").forEach(t => t.addEventListener("click", () => {
  $$(".tab").forEach(x => { x.classList.toggle("on", x === t); x.setAttribute("aria-selected", x === t); });
  $$(".panel").forEach(p => p.classList.toggle("on", p.id === "p" + t.dataset.t));
}));

/* ================= タブ1 ================= */
// 各ノード：c=[言葉, 確率(%), 次のノード, 変な言葉フラグ]  h=ハルシネーション時の候補
const N = {
  a0: { c: [["晴れ", 55, "a1"], ["くもり", 25, "a2"], ["どうかな？", 12, "a3"], ["リンゴ", 8, "a4", 1]] },
  a1: { c: [["お出かけ日和です", 60], ["洗濯日和ですね", 30], ["暑くなりそうです", 10]] },
  a2: { c: [["傘があると安心です", 50], ["過ごしやすい一日です", 35], ["空が重たいですね", 15]] },
  a3: { c: [["空を見てみましょう", 55], ["天気予報次第です", 35], ["宇宙人に聞いてください", 10, "", 1]] },
  a4: { c: [["が美味しい季節ですね", 60, "a5"], ["が空から降ってきます", 25, "a5"], ["の気持ち次第です", 15, "a5"]] },
  a5: { c: [["…あれ、天気の話でしたっけ？", 50], ["でも文として成立はしています", 30], ["AIは意味を理解していません", 20]] },
  b0: { c: [["カレーライス", 45, "b1"], ["ラーメン", 30, "b2"], ["宿題", 20, "b3", 1], ["消しゴム", 5, "b4", 1]] },
  b1: { c: [["スパイスが効いておいしかった", 50], ["辛さ控えめの甘口でした", 30], ["福神漬けが決め手でした", 20]] },
  b2: { c: [["味噌ラーメンでした", 45], ["こってり豚骨でした", 35], ["替え玉もしました", 20]] },
  b3: { c: [["を食べ…られませんでした", 50, "", 1], ["の答えを写しました", 30], ["のページがおいしかったです", 20, "", 1]] },
  b4: { c: [["を食べると危険です", 45], ["の味は不明です", 35], ["はおやつではありません", 20]] },
  c0: {
    c: [["情報がありません", 85], ["架空の料理です", 10], ["わかりません", 5]],
    h: [["タピオカ粉を練り込んだ麺", 45, "c1"], ["原宿発祥のスイーツ系ラーメン", 35, "c2"], ["タピオカが100粒入ったスープ", 15, "c3"], ["わかりません", 5]]
  },
  c1: { c: [["で、モチモチ食感が人気だそうです", 50], ["を使った新定番だと言われています", 50]] },
  c2: { c: [["で、行列ができるそうです", 50], ["の限定メニューだったはずです", 50]] },
  c3: { c: [["で、飲むラーメンとも呼ばれます", 50], ["を食べきると記念品がもらえます", 50]] }
};
const TOPICS = { A: ["今日の天気は", "a0"], B: ["昨日の夜ごはんに食べたのは", "b0"], C: ["今話題の『超絶タピオカラーメン』の正体は", "c0"] };
const S = { topic: "A", node: "a0", steps: [], done: false, busy: false, hallu: false, T: 1 };

function view1() {
  const n = N[S.node], useH = S.hallu && n.h, arr = useH ? n.h : n.c;
  const base = arr.map(x => x[1] * (S.hallu && !n.h && x[3] ? 3 : 1)); // 暴走モードでは変な言葉が選ばれやすくなる
  const sum = base.reduce((a, b) => a + b, 0);
  return { arr, ps: withTemp(base.map(b => b / sum), S.T), useH };
}

function render1() {
  const v = view1();
  $("#sentence1").innerHTML = TOPICS[S.topic][0] + S.steps.map(s => `<mark>${s.word}</mark>`).join("") + (S.done ? "" : '<span class="cur">▌</span>');
  const box = $("#cands1");
  if (S.done) { box.innerHTML = '<p class="hint">文章が完成しました！下の「AIの頭の中」を読んでみよう。</p>'; }
  else { box.innerHTML = rowsHTML(v.arr.map(x => x[0]), v.ps); }
  $("#roll1").disabled = S.done || S.busy;
  $("#modeName").textContent = S.hallu ? "ハルシネーション＆暴走モード（知ったかぶりAI）" : "通常モード（誠実・堅実なAI）";
  drawNet(v, S.done);
}

function choose1(i) {
  if (S.done) return;
  const v = view1(), x = v.arr[i];
  S.steps.push({ word: x[0], p: v.ps[i], odd: !!x[3], lie: v.useH && !!x[2] || (v.useH && S.node === "c0" && i < 3), topic: S.topic });
  if (x[2]) S.node = x[2]; else S.done = true;
  render1();
  if (S.done) showReport();
}

$("#cands1").addEventListener("click", e => { const b = e.target.closest(".cand"); if (b && !S.busy) choose1(+b.dataset.i); });
$("#roll1").addEventListener("click", () => {
  if (S.done || S.busy) return;
  S.busy = true; $("#roll1").disabled = true;
  const btns = $$("#cands1 .cand"), v = view1();
  spin(btns, v.ps, i => { S.busy = false; choose1(i); });
});
function reset1() {
  S.node = TOPICS[S.topic][1]; S.steps = []; S.done = false; S.busy = false;
  $("#report1").hidden = true; render1();
}
$("#reset1").addEventListener("click", reset1);
$("#topic").addEventListener("change", e => { S.topic = e.target.value; reset1(); });
$("#hallu").addEventListener("change", e => { S.hallu = e.target.checked; if (!S.busy) render1(); });
$("#temp").addEventListener("input", e => { S.T = +e.target.value; $("#tempVal").textContent = S.T.toFixed(1); if (!S.busy) render1(); });

function showReport() {
  const items = S.steps.map(s => `<li>「${s.word}」は <b>${fmt(s.p)}</b> の確率でした${s.odd && s.p < 0.2 ? "（低い確率でも、サイコロしだいで選ばれることがあります）" : ""}</li>`).join("");
  const total = S.steps.reduce((a, s) => a * s.p, 1);
  let extra = "";
  if (S.topic === "C") {
    extra = S.hallu && S.steps[0] && S.steps[0].word !== "わかりません"
      ? "<p>🌀 <b>ハルシネーション発生！</b> 「超絶タピオカラーメン」は存在しない料理です。でもAIは「わかりません」と言うことを学んでいないと、<b>それっぽく続く言葉</b>の確率が高くなり、もっともらしい嘘をつくのです。AIの答えは、必ず自分でも確かめましょう。</p>"
      : "<p>✅ このAIは「情報がありません」と正直に答える確率が高い設定でした。知らないことを知らないと言える性格は、学習のしかた次第で変わります。</p>";
  }
  const oddUsed = S.steps.some(s => s.odd);
  $("#report1").innerHTML = `<h2>🧠 AIの頭の中レポート：なぜこの文章になったの？</h2>
    <p>完成した文：<b>${TOPICS[S.topic][0]}${S.steps.map(s => s.word).join("")}</b></p>
    <ul>${items}</ul>
    <p>この組み合わせが出る確率は、すべてかけ算して約 <b>${(total * 100).toFixed(2)}%</b>。AIは意味を考えているのではなく、<b>「次に続く言葉の確率」でサイコロを振って</b>文章を作っています。</p>
    ${oddUsed ? "<p>低確率の言葉を選ぶと、AIは無理やり文脈をつなごうとして、ちょっと変な文章になります。</p>" : ""}
    <p>Temperature（ランダム度）は <b>${S.T.toFixed(1)}</b> でした。低いほど1位が選ばれやすく、高いほど意外な言葉が混ざります。</p>${extra}`;
  $("#report1").hidden = false;
  $("#report1").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/* ニューラルネットワーク図（SVG）：出力層への線の太さ＝確率 */
function drawNet(v, done) {
  const W = 760, H = 270, xs = [70, 230, 390, 560];
  const hid = [0, 1].map(() => Array.from({ length: 5 }, (_, i) => 35 + i * 50));
  const outs = v.arr.map((x, i) => (H / (v.arr.length + 1)) * (i + 1));
  const inY = H / 2;
  let g = "";
  hid[0].forEach(y => g += `<line x1="${xs[0]}" y1="${inY}" x2="${xs[1]}" y2="${y}" stroke="#c9d3f5" stroke-width="1.5"/>`);
  hid[0].forEach(a => hid[1].forEach(b => g += `<line x1="${xs[1]}" y1="${a}" x2="${xs[2]}" y2="${b}" stroke="#dde4fa" stroke-width="1"/>`));
  const chosen = S.steps.length && done ? v.arr.findIndex(x => x[0] === S.steps[S.steps.length - 1].word) : -1;
  hid[1].forEach(a => outs.forEach((y, i) => g += `<line x1="${xs[2]}" y1="${a}" x2="${xs[3]}" y2="${y}" stroke="#7b5cff" stroke-opacity="${0.25 + v.ps[i] * 0.7}" stroke-width="${0.6 + v.ps[i] * 9}"/>`));
  hid.forEach((col, c) => col.forEach(y => g += `<circle cx="${xs[c + 1]}" cy="${y}" r="11" fill="#ffd23f" fill-opacity="${0.4 + Math.random() * 0.6}" stroke="#1f2a56" stroke-width="2.5"/>`));
  const cur = (TOPICS[S.topic][0] + S.steps.map(s => s.word).join("")).slice(-9);
  g += `<rect x="8" y="${inY - 32}" width="120" height="64" rx="14" fill="#ff6b9d" stroke="#1f2a56" stroke-width="3"/><text x="68" y="${inY - 8}" text-anchor="middle" font-size="11" fill="#fff" font-weight="800">入力層</text><text x="68" y="${inY + 14}" text-anchor="middle" font-size="12" fill="#fff" font-weight="800">…${cur}</text>`;
  v.arr.forEach((x, i) => {
    const t = x[0].length > 9 ? x[0].slice(0, 9) + "…" : x[0];
    g += `<circle cx="${xs[3]}" cy="${outs[i]}" r="12" fill="${(i === chosen) ? "#2ec4b6" : "#fff"}" stroke="#1f2a56" stroke-width="3"/><text x="${xs[3] + 20}" y="${outs[i] + 4}" font-size="12" font-weight="800" fill="#1f2a56">${t} ${(v.ps[i] * 100).toFixed(0)}%</text>`;
  });
  g += `<text x="${xs[1]}" y="12" text-anchor="middle" font-size="11" fill="#4a5584">中間層</text><text x="${xs[3]}" y="12" text-anchor="middle" font-size="11" fill="#4a5584">出力層</text>`;
  $("#net").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="ニューラルネットワークの図">${g}</svg>`;
}

/* ================= タブ2 ================= */
const DS = {
  std: { name: "📰 標準データ（教科書・ニュース）", p: {
    "今日の天気は": [["晴れです", 50], ["くもりです", 30], ["雨の予報です", 15], ["全国的に穏やかです", 5]],
    "昨日の夜ごはんは": [["カレーでした", 40], ["ラーメンでした", 30], ["焼き魚でした", 20], ["家族で食べました", 10]] } },
  kan: { name: "🗣️ 関西弁データ（SNS・お笑い）", p: {
    "今日の天気は": [["めっちゃ晴れやで", 45], ["ほんまにくもりやなぁ", 25], ["雨やん、ほなアカンわ", 20], ["知らんがな！", 10]],
    "昨日の夜ごはんは": [["お好み焼きやってん", 40], ["たこ焼きやで、ほんま最高", 30], ["カレーやったわ、知らんけど", 20], ["ボケてラーメン食べたわ", 10]] } },
  gur: { name: "🍽️ グルメ評論家データ（食レポ記事）", p: {
    "今日の天気は": [["陽光が食材を輝かせる、絶好の食べ歩き日和", 40], ["しっとりとした曇天、出汁の香りが際立つ", 30], ["雨上がりの石畳に、湯気の立つ一皿が映える", 20], ["空は炊きたての白米のように澄み渡る", 10]],
    "昨日の夜ごはんは": [["とろける脂の甘みが口いっぱいに広がる絶品でした", 40], ["外はサクッと、中はジューシーな一皿", 30], ["芳醇な香りが鼻腔をくすぐる逸品", 20], ["余韻まで美味しい、計算され尽くした味わい", 10]] } },
  chu: { name: "🐉 中二病データ（ファンタジー小説）", p: {
    "今日の天気は": [["漆黒の闇に包まれし雷雨", 40], ["我が右目が疼く…嵐の予兆か", 30], ["天界の門が開き、光が降り注ぐ", 20], ["封印されし太陽が目覚める", 10]],
    "昨日の夜ごはんは": [["禁断の黒き液体（カレー）を喰らった", 40], ["闇の麺類を我が身に取り込んだ", 30], ["魔王軍の晩餐に招かれた", 20], ["聖なる白き米を捧げた", 10]] } }
};
const S2 = { ds: "std", text: "", busy: false };

function render2() {
  const pr = $("#prompt2").value, list = DS[S2.ds].p[pr], ps = list.map(x => x[1] / 100);
  $("#dsBtns").innerHTML = Object.entries(DS).map(([k, d]) => `<button class="ds ${k === S2.ds ? "on" : ""}" data-k="${k}">${d.name}</button>`).join("");
  $("#sentence2").innerHTML = pr + (S2.text ? `<mark>${S2.text}</mark>` : '<span class="cur">▌</span>');
  $("#cands2").innerHTML = rowsHTML(list.map(x => x[0]), ps);
  $("#compare2").innerHTML = '<div class="cmp">' + Object.values(DS).map(d => { const t = d.p[pr][0]; return `<b>${d.name.replace(/（.*）/, "")}</b><span>${pr}${t[0]}（${t[1]}%）</span>`; }).join("") + "</div>";
  $("#note2").innerHTML = "<h2>💡 AIに人格はあるの？</h2><p>同じ入力なのに、答えがまるで別人のようになりましたね。でもAIに性格や意志があるわけではありません。<b>学習させたデータの統計（確率）が、そのまま出力に表れている</b>だけです。偏ったデータで学べば、AIも偏った言葉づかいになります。</p>";
  $("#roll2").disabled = S2.busy;
}
function choose2(i) {
  const pr = $("#prompt2").value;
  S2.text = DS[S2.ds].p[pr][i][0]; render2();
}
$("#dsBtns").addEventListener("click", e => { const b = e.target.closest(".ds"); if (b) { S2.ds = b.dataset.k; S2.text = ""; render2(); } });
$("#prompt2").addEventListener("change", () => { S2.text = ""; render2(); });
$("#cands2").addEventListener("click", e => { const b = e.target.closest(".cand"); if (b && !S2.busy) choose2(+b.dataset.i); });
$("#reset2").addEventListener("click", () => { S2.text = ""; render2(); });
$("#roll2").addEventListener("click", () => {
  if (S2.busy) return;
  S2.busy = true; $("#roll2").disabled = true;
  const ps = DS[S2.ds].p[$("#prompt2").value].map(x => x[1]);
  spin($$("#cands2 .cand"), ps, i => { S2.busy = false; choose2(i); });
});

/* ================= タブ3 ================= */
const INIT = [["リンゴ", 60, false], ["消しゴム", 25, false], ["晴れ", 10, true], ["くもり", 5, true]];
let W = INIT.map(x => ({ w: x[0], p: x[1], nat: x[2] }));
let tries = 0;

function render3(keepFocus) {
  if (!keepFocus) {
    $("#weights").innerHTML = W.map((x, i) => `<div class="w ${x.nat ? "nat" : ""}"><span class="wn">${x.w}</span><input type="range" min="0" max="100" value="${x.p}" data-i="${i}" aria-label="${x.w}の確率"><span class="pct">${x.p}%</span><span></span><span class="bar"><i style="width:${x.p}%"></i></span></div>`).join("");
  } else {
    $$("#weights .w").forEach((row, i) => {
      row.querySelector("input").value = W[i].p;
      row.querySelector(".pct").textContent = W[i].p + "%";
      row.querySelector(".bar i").style.width = W[i].p + "%";
    });
  }
  const nat = W.filter(x => x.nat).reduce((a, x) => a + x.p, 0);
  $("#meterFill").style.width = Math.min(nat, 100) + "%";
  $("#meterText").textContent = `自然な言葉（晴れ・くもり）の合計：${nat}%　${nat >= 80 ? "✨ 合格ライン！" : "（あと " + (80 - nat) + "%）"}`;
}
function setW(i, v) {
  v = Math.round(v);
  const others = W.map((x, j) => j).filter(j => j !== i), rest = 100 - v, s = others.reduce((a, j) => a + W[j].p, 0);
  const vals = W.map((x, j) => j === i ? v : Math.round(s === 0 ? rest / others.length : x.p * rest / s));
  let diff = 100 - vals.reduce((a, b) => a + b, 0);
  if (diff) { const k = others.reduce((m, j) => vals[j] >= vals[m] ? j : m, others[0]); vals[k] += diff; }
  W.forEach((x, j) => x.p = Math.max(0, vals[j]));
  render3(true);
}
$("#weights").addEventListener("input", e => { if (e.target.matches("input")) setW(+e.target.dataset.i, +e.target.value); });
$("#test3").addEventListener("click", () => {
  const x = W[pick(W.map(a => a.p))];
  tries++;
  const log = $("#out3");
  log.insertAdjacentHTML("afterbegin", `<div>${tries}回目：今日の天気は<mark style="background:#ffd23f">${x.w}</mark>${x.nat ? "です。👍" : "…？ 変な文章！"}</div>`);
  while (log.children.length > 6) log.lastChild.remove();
  const nat = W.filter(a => a.nat).reduce((a, b) => a + b.p, 0);
  $("#clear3").hidden = nat < 80;
  if (nat >= 80) $("#clear3").scrollIntoView({ behavior: "smooth", block: "nearest" });
});
$("#reset3").addEventListener("click", () => {
  W = INIT.map(x => ({ w: x[0], p: x[1], nat: x[2] })); tries = 0;
  $("#out3").innerHTML = ""; $("#clear3").hidden = true; render3(false);
});

/* 初期表示 */
render1(); render2(); render3(false);
