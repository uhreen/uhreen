(() => {
  const MODES = [24, 64, 240, 1000];
  const CHOICES = [["Strongly agree",2],["Agree",1],["Neutral",0],["Disagree",-1],["Strongly disagree",-2]];
  const $ = id => document.getElementById(id);
  const screens = { start:$("screen-start"), quiz:$("screen-quiz"), result:$("screen-result") };
  const show = n => Object.entries(screens).forEach(([k,el]) => el.classList.toggle("active", k===n));
  const AXES = window.AXES, BANK = window.QUESTIONS;
  const axisName = id => AXES.find(a => a.id===id).name;

  let quiz = [], answers = [], i = 0;

  const shuffle = arr => { const a = arr.slice(); for (let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]];} return a; };

  // Balanced pick: round-robin across axes so every axis gets equal questions.
  function pick(n){
    const pools = AXES.map(ax => shuffle(BANK.filter(q => q.a===ax.id)));
    const out = [];
    let k = 0;
    while (out.length < n && pools.some(p => p.length)) {
      const p = pools[k++ % pools.length];
      if (p.length) out.push(p.pop());
    }
    return shuffle(out);
  }

  // Start screen
  $("modes").innerHTML = MODES.map(n => {
    const ok = BANK.length >= n;
    const mins = Math.ceil(n*0.12);
    const idx = String(MODES.indexOf(n)+1).padStart(2,"0");
    return `<button class="mode" data-n="${n}" ${ok?"":"disabled"}><div class="tag">MODE ${idx}</div><b>${n}</b><span>questions</span><small>${ok?`> ~${mins} MIN`:`LOCKED · +${n-BANK.length} NEEDED`}</small></button>`;
  }).join("");
  $("modes").addEventListener("click", e => {
    const b = e.target.closest(".mode"); if (!b || b.disabled) return;
    quiz = pick(+b.dataset.n); answers = []; i = 0; render(); show("quiz");
  });

  // Quiz screen
  $("answers").innerHTML = CHOICES.map((c,k) => `<button class="answer" data-v="${c[1]}"><kbd>${k+1}</kbd>${c[0]}</button>`).join("");
  function render(){
    const q = quiz[i];
    $("question").textContent = q.t;
    $("axis-tag").textContent = axisName(q.a);
    $("counter").textContent = `${i+1} / ${quiz.length}`;
    $("bar").style.width = (i/quiz.length*100) + "%";
  }
  function answer(v){
    answers[i] = v; i++;
    if (i >= quiz.length) return finish();
    render();
  }
  $("answers").addEventListener("click", e => { const b = e.target.closest(".answer"); if (b) answer(+b.dataset.v); });
  $("back").addEventListener("click", () => { if (i>0){ i--; answers.pop(); render(); } else show("start"); });
  document.addEventListener("keydown", e => {
    if (!screens.quiz.classList.contains("active")) return;
    const k = parseInt(e.key,10);
    if (k>=1 && k<=5) answer(CHOICES[k-1][1]);
    if (e.key==="Backspace") $("back").click();
  });

  // Scoring: -100 .. +100 per axis
  function score(){
    const sum = {}, max = {};
    AXES.forEach(a => { sum[a.id]=0; max[a.id]=0; });
    quiz.forEach((q,k) => { sum[q.a] += q.d * answers[k]; max[q.a] += 2; });
    return AXES.map(a => ({ ...a, v: max[a.id] ? Math.round(sum[a.id]/max[a.id]*100) : 0 }));
  }
  const lean = v => Math.abs(v)<15 ? "Centrist" : (Math.abs(v)<50?"Leaning ":"Strongly ");

  function finish(){
    $("bar").style.width = "100%";
    const r = score();
    const strongest = r.slice().sort((a,b) => Math.abs(b.v)-Math.abs(a.v)).slice(0,2);
    $("headline").textContent = strongest.map(s => (Math.abs(s.v)<15?"Balanced on ":"")+(s.v<0?s.left:s.right)).join(" · ");
    $("summary").textContent = `Based on ${quiz.length} questions. Your strongest positions are on ${strongest.map(s=>s.name.toLowerCase()).join(" and ")}.`;
    $("bars").innerHTML = r.map(a => {
      const side = a.v<0 ? a.left : a.right;
      return `<div class="axis-row"><div class="labels"><span class="${a.v<-14?"on":""}">${a.left}</span><span>${a.name}</span><span class="${a.v>14?"on":""}">${a.right}</span></div>
      <div class="track"><div class="fill" data-v="${a.v}"></div><div class="dot" data-v="${a.v}"></div></div>
      <div class="pct">${Math.abs(a.v)<15?"Centrist":Math.abs(a.v)+"% "+side}</div></div>`;
    }).join("");
    drawRadar(r);
    $("note").textContent = quiz.length < 64 ? "Short tests are rough. Try a longer one for more accurate results." : "";
    window._last = r;
    const nickLand = document.getElementById("nick-land");
if (nickLand) {
  nickLand.hidden = !(
    window._ideologyResults &&
    window._ideologyResults.some(
      ideology => ideology.name === "Left Accelerationism"
    )
  );
}
    show("result");
    requestAnimationFrame(() => setTimeout(() => {
      document.querySelectorAll(".dot").forEach(d => d.style.left = (50 + (+d.dataset.v)/2) + "%");
      document.querySelectorAll(".fill").forEach(f => { const v=+f.dataset.v; f.style.left = (v<0 ? 50+v/2 : 50)+"%"; f.style.width = Math.abs(v)/2+"%"; });
    }, 50));
  }

  function drawRadar(r){
    const cx=160, cy=160, R=100, n=r.length;
    const pt = (k,s) => { const ang = -Math.PI/2 + k*2*Math.PI/n; return [cx+Math.cos(ang)*R*s, cy+Math.sin(ang)*R*s]; };
    let g = `<defs>
      <linearGradient id="rs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27f0ff"/><stop offset="1" stop-color="#ff2bd6"/></linearGradient>
      <radialGradient id="rg"><stop offset="0" stop-color="#27f0ff" stop-opacity=".45"/><stop offset="1" stop-color="#ff2bd6" stop-opacity=".18"/></radialGradient>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`;
    [0.25,0.5,0.75,1].forEach(s => g += `<polygon class="grid" points="${r.map((_,k)=>pt(k,s).join(",")).join(" ")}"/>`);
    r.forEach((_,k) => { const [x,y]=pt(k,1); g += `<line class="grid" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`; });
    // radar shows how far toward the RIGHT pole (0 = full left, 1 = full right)
    const shape = r.map((a,k) => pt(k,(a.v+100)/200).join(",")).join(" ");
    g += `<polygon class="shape" points="${shape}"/>`;
    r.forEach((a,k) => { const [x,y]=pt(k,(a.v+100)/200); g += `<circle cx="${x}" cy="${y}" r="3"/>`; });
    r.forEach((a,k) => { const [x,y]=pt(k,1.25); g += `<text x="${x}" y="${y+3}">${a.name}</text>`; });
    $("radar").innerHTML = g;
  }

  $("copy").addEventListener("click", async e => {
    const text = "My uhreen results:\n" + window._last.map(a => `${a.name}: ${a.v<0?a.left:a.right} (${Math.abs(a.v)}%)`).join("\n");
    try { await navigator.clipboard.writeText(text); e.target.textContent = "Copied ✓"; setTimeout(()=>e.target.textContent="Copy result",1500); } catch {}
  });
  $("restart").addEventListener("click", () => show("start"));
})();
