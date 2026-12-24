// Throwaway: draws a proposed trail interface over the live trail screen. mock('a' | 'b' | 'c')
const css = `
.m-off{display:none!important}
.m-top{position:absolute;z-index:5;left:10px;right:10px;top:10px;color:#233041}
.m-name{display:flex;justify-content:space-between;align-items:center;margin-bottom:7px}
.m-pill{display:flex;align-items:center;gap:4px;height:30px;padding:0 12px;border:3px solid #233041;border-radius:16px;background:#fffdf6;font-size:15px;font-weight:900}
.m-pill img{width:20px;height:20px;image-rendering:pixelated}
.m-rail{position:relative;display:flex;align-items:center;justify-content:space-between;height:46px;padding:0 8px 0 10px;border:3px solid #233041;border-radius:18px;background:#fffdf6;box-shadow:0 4px 0 #233041}
.m-rail i{flex:1;height:7px;margin:0 -2px;background:#ddd2b8;border-block:2px solid #233041}
.m-rail i.w{background:#ffc23c}
.m-dot{position:relative;flex:none;display:grid;place-items:center;width:28px;height:28px;border:3px solid #233041;border-radius:50%;background:#efe6d0}
.m-dot img,.m-dot svg{width:20px;height:20px;image-rendering:pixelated}
.m-dot.done{background:#ffc23c;width:24px;height:24px;font-size:14px;font-weight:900}
.m-dot.here{width:38px;height:38px;background:#bfe3ff;box-shadow:0 0 0 3px #fff,0 0 0 5px #233041}
.m-dot.here>*{width:32px!important;height:32px!important}
.m-dot.next{background:#ffb3a8}
.m-dot.boss{width:44px;height:44px;margin:-10px -4px -6px 0;border-radius:14px;background:#ffd9cf}
.m-dot.boss>*{width:38px!important;height:38px!important}
.m-at{position:absolute;transform:translate(-50%,-100%);z-index:4;text-align:center}
.m-at>img,.m-at>svg,.m-at .m-s{display:block;image-rendering:pixelated}
.m-hp{width:36px;height:7px;margin:1px auto 0;border:2px solid #233041;border-radius:5px;background:#5a4a4a;overflow:hidden}
.m-hp b{display:block;height:100%;background:#53cc7a}.m-hp b.low{background:#ffb52e}
.m-sh{position:absolute;left:50%;bottom:4px;width:70%;height:12px;margin-left:-35%;border-radius:50%;background:rgba(35,25,35,.32);z-index:-1}
.down{filter:grayscale(1) brightness(.85)}.down>:first-child{opacity:.6}
.m-sign{display:inline-block;padding:2px 10px 3px;border:3px solid #233041;border-radius:10px;background:#fffdf6;font-size:14px;font-weight:900;white-space:nowrap}
.m-sign.on{background:#ff5d5d;color:#fff;text-shadow:-1.5px 0 #233041,1.5px 0 #233041,0 -1.5px #233041,0 1.5px #233041}
.m-foes{display:flex;justify-content:center}.m-foes>*{width:60px!important;height:60px!important;margin:0 -7px;image-rendering:pixelated}
.m-ring{position:absolute;transform:translate(-50%,-50%);width:124px;height:46px;border:5px solid #ff5d5d;border-radius:50%;box-shadow:0 0 0 3px #fff,inset 0 0 0 3px #fff;z-index:2}
.m-dock{position:absolute;z-index:5;left:12px;right:12px;bottom:12px;color:#233041}
.m-dock .big-key-holder{width:100%;height:86px}
.m-info{display:flex;align-items:center;justify-content:space-between;min-height:42px;margin-bottom:8px;padding:0 14px;border:3px solid #233041;border-radius:14px;background:#fffdf6;font-weight:900;font-size:17px}
small{display:block;font-size:13px;font-weight:700;line-height:1.2}.m-info small{max-width:215px}.m-info{padding-block:5px}.m-loot{display:flex;gap:12px}.m-loot .cmp-loot-chip{font-size:16px}
.m-cards{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-bottom:9px}
.m-card{position:relative;padding:4px 0 5px;border:3px solid #233041;border-radius:10px;box-shadow:0 4px 0 #233041}
.m-card>:first-child{display:block;width:50px!important;height:50px!important;margin:0 auto;image-rendering:pixelated}
.m-card .m-hp{width:44px;height:8px}
.m-bub{position:absolute;z-index:6;width:216px;padding:9px 10px 10px;border:3px solid #233041;border-radius:16px;background:#fffdf6;box-shadow:0 5px 0 rgba(35,48,65,.45);text-align:center;color:#233041}
.m-bub:after{content:'';position:absolute;left:var(--tip);bottom:-13px;width:20px;height:20px;margin-left:-10px;background:#fffdf6;border:solid #233041;border-width:0 3px 3px 0;transform:rotate(45deg)}
.m-bub b{font-size:17px;font-weight:900}.m-bub .m-foes>*{width:72px!important;height:72px!important;margin:0}.m-bub .m-loot{justify-content:center}
.m-stage{position:absolute;z-index:4;left:0;right:0;bottom:0;height:398px;border-top:4px solid #233041;background:linear-gradient(var(--road-ground-light),var(--road-ground) 34%,var(--road-ground-dark));color:#233041}
.m-stage:before{content:'';position:absolute;left:50%;top:0;bottom:0;width:250px;margin-left:-125px;background:#eedfb6;clip-path:polygon(34% 0,66% 0,100% 100%,0 100%)}
.m-stage .m-foes>*{width:92px!important;height:92px!important;margin:0 2px}
.m-tabs{position:absolute;top:-22px;left:0;right:0;display:flex;justify-content:center;gap:10px;z-index:3}
.m-tabs .m-sign{font-size:17px;padding:4px 18px 5px}
.road-camp{z-index:1!important}
`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (q, r = document) => r.querySelector(q);
const $$ = (q, r = document) => [...r.querySelectorAll(q)];
const html = (s) => Object.assign(document.createElement('div'), { innerHTML: s }).firstElementChild;
const TINT = ['#4b9fe8', '#c6b58c', '#f0703f', '#c6b58c', '#7b6c98', '#f0703f'];

export async function mock(v, sel = 0) {
  $('#m-css')?.remove();
  $$('.m-gen').forEach((e) => e.remove());
  $$('.m-off').forEach((e) => e.classList.remove('m-off'));
  document.head.append(Object.assign(document.createElement('style'), { id: 'm-css', textContent: css }));
  const screen = $('.cmp-trail-screen'), world = $('.road-world'), scroll = $('.road-scroll');
  const party = $$('.cmp-strip-hero').map((e) => ({ art: e.firstElementChild.outerHTML.replace('cmp-strip-portrait', 'm-s'), down: e.classList.contains('is-down') }));
  party.forEach((p, i) => (p.hp = p.down ? 0 : i === 1 ? 62 : i === 4 ? 34 : 100));
  const nexts = $$('.cmp-stop.is-next');
  const stops = [];
  for (const b of nexts) {
    b.click();
    await wait(60);
    stops.push({
      at: b.parentElement,
      title: $('.cmp-stop-card-title').textContent.split(' ·')[0],
      full: $('.cmp-stop-card-title').textContent,
      line: $('.cmp-stop-card-line')?.textContent ?? '',
      foes: $$('.cmp-stop-foes > *').map((e) => e.outerHTML.replace('cmp-stop-foe', '')).join(''),
      loot: $('.cmp-stop-loot')?.innerHTML ?? '',
    });
  }
  nexts[sel].click();
  await wait(60);
  const xy = (e) => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top) });
  const hereEl = $('.cmp-road-at.is-here');
  const here = hereEl ? xy(hereEl) : xy($('.road-camp'));
  const title = $('.cmp-road-title').textContent;
  [$('.cmp-road-title'), $('.cmp-road-dock'), $('.road-token-at')].forEach((e) => e.classList.add('m-off'));
  const s0 = stops[sel];
  const add = (to, s) => {
    const e = html(s);
    e.classList.add('m-gen');
    to.append(e);
    return e;
  };
  const hp = (p) => `<div class="m-hp"><b class="${p.hp < 50 ? 'low' : ''}" style="width:${p.hp}%"></b></div>`;
  const key = (w) => `<span class="big-key-holder"><button class="big-key is-launch"><span class="big-key-base"></span><span class="big-key-cap">${w}</span></button></span>`;

  // Shared: the name, the Paint carried, and the whole walk on one rail with the lead's face where the party is.
  const floors = {};
  $$('.cmp-road-at').forEach((e) => (floors[e.style.top] ??= []).push(e));
  const rail = Object.entries(floors)
    .sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]))
    .map(([, els]) => {
      const art = $('.cmp-stop-face', els[0]).innerHTML;
      if (els.some((e) => e.classList.contains('is-here'))) return `<i class="w"></i><span class="m-dot here">${party[0].art}</span>`;
      if (els.some((e) => e.classList.contains('is-done'))) return `<i class="w"></i><span class="m-dot done">✓</span>`;
      if ($('.is-boss', els[0])) return `<i></i><span class="m-dot boss">${art}</span>`;
      return `<i></i><span class="m-dot ${els[0].classList.contains('is-next') ? 'next' : ''}">${art}</span>`;
    })
    .join('');
  const start = hereEl ? '<span class="m-dot done">✓</span>' : `<span class="m-dot here">${party[0].art}</span>`;
  const paint = $('.cmp-pill.is-carried')?.innerHTML;
  add(screen, `<div class="m-top"><div class="m-name"><span class="m-pill">${title}</span>${paint ? `<span class="m-pill">${paint}</span>` : ''}</div><div class="m-rail">${start}${rail}</div></div>`);

  const hero = (p, x, y, size) =>
    add(world, `<div class="m-at ${p.down ? 'down' : ''}" style="left:${x}px;top:${y}px;z-index:${Math.round(y / 10)}"><div style="position:relative"><span class="m-sh"></span><div style="width:${size}px;height:${size}px" class="m-fit">${p.art}</div></div></div>`).firstElementChild.insertAdjacentHTML('beforebegin', hp(p));
  const foesOnRoad = () =>
    stops.forEach((s, i) => {
      const p = xy(s.at);
      $('.cmp-stop-face', s.at).classList.add('m-off');
      if (i === sel) add(world, `<div class="m-ring" style="left:${p.x}px;top:${p.y + 26}px"></div>`);
      add(world, `<div class="m-at" style="left:${p.x}px;top:${p.y + 34}px;z-index:8"><div class="m-foes">${s.foes}</div></div>`);
      add(world, `<div class="m-at" style="left:${p.x}px;top:${p.y + 72}px;z-index:9"><span class="m-sign ${i === sel ? 'on' : ''}">${s.title}</span></div>`);
    });
  const view = (y) => {
    scroll.scrollTop = y;
  };
  if (hereEl) $('.cmp-stop-face', hereEl).classList.add('m-off');

  if (v === 'a') {
    hero(party[0], here.x, here.y + 40, 82);
    [[-46, 104], [42, 112], [-50, 172], [40, 180], [-6, 232]].forEach(([dx, dy], i) => party[i + 1] && hero(party[i + 1], here.x + dx - dy * 0.08, here.y + dy, 60));
    foesOnRoad();
    add(screen, `<div class="m-dock"><div class="m-info"><span>${s0.full}${s0.line ? `<small>${s0.line}</small>` : ''}</span><span class="m-loot">${s0.loot}</span></div>${key('Fight!')}</div>`);
    view(here.y - 395);
  }
  if (v === 'b') {
    add(world, `<div class="m-at" style="left:${here.x}px;top:${here.y + 34}px"><div class="m-fit" style="width:88px;height:88px">${party[0].art}</div></div>`);
    const p = xy(s0.at), left = Math.max(10, Math.min(168, p.x - 108));
    const bub = add(world, `<div class="m-bub" style="left:${left}px;--tip:${p.x - left - 3}px"><b>${s0.full}</b>${s0.line ? `<small>${s0.line}</small>` : ''}<div class="m-foes">${s0.foes}</div><div class="m-loot">${s0.loot}</div></div>`);
    bub.style.top = `${p.y - 56 - bub.offsetHeight}px`;
    add(screen, `<div class="m-dock"><div class="m-cards">${party.map((q, i) => `<div class="m-card ${q.down ? 'down' : ''}" style="background:${TINT[i]}">${q.art}${hp(q)}</div>`).join('')}</div>${key('Fight!')}</div>`);
    view(here.y - 470);
  }
  if (v === 'c') {
    add(world, `<div class="m-at" style="left:${here.x}px;top:${here.y + 34}px"><div class="m-fit" style="width:76px;height:76px">${party[0].art}</div></div>`);
    const st = add(screen, `<div class="m-stage"><div class="m-tabs">${stops.map((s, i) => `<span class="m-sign ${i === sel ? 'on' : ''}">${s.title}</span>`).join('')}</div><div class="m-at" style="left:50%;top:128px"><div class="m-foes">${s0.foes}</div></div><div class="m-pill m-loot" style="position:absolute;left:50%;top:130px;transform:translateX(-50%);z-index:3">${s0.loot}</div></div>`);
    [[118, 216], [276, 216], [48, 268], [148, 284], [246, 284], [346, 268]].forEach(([x, y], i) => {
      const q = party[i];
      if (q) st.append(html(`<div class="m-at ${q.down ? 'down' : ''}" style="left:${x}px;top:${y}px;z-index:${y}"><div style="position:relative"><span class="m-sh"></span><div class="m-fit" style="width:80px;height:80px">${q.art}</div></div>${hp(q)}</div>`));
    });
    add(screen, `<div class="m-dock" style="z-index:900">${key('Fight!')}</div>`);
    view(here.y - 290);
  }
  $$('.m-fit > *').forEach((e) => {
    e.style.cssText += ';width:100%;height:100%';
  });
  return 'ok';
}
