const LOOKS=[['A','The box on the counter','Nibbit has the Essence Box right beside him at the top. Palettes keep the cards you know, with New stock next to their title.'],['B','Showroom','The Palette you tap is shown big, with its boost and its Buy button right there, so no popup. The box and New stock are tiles with the rest.'],['C','Shelves, counter at your thumb','Heroes stand on the shelves with price tags. Nibbit and the box have the counter along the bottom, always in reach.']];
const I=S.icons,NEXT=25;
const pr=(n,p)=>`<span class="pr ${p<n?'no':''}"><img src="${I.paint}">${n}</span>`;
const bf=(w,full)=>`<span class="bf">${w.stats.map(([k,n])=>`<i><span class="${k}">${k}</span> +${n}</i>`).join('')}</span>`;
const up=w=>`<div class="up">${w.stats.map(([k,n,v])=>`<span class="${k}">${k}</span> ${v} → ${v+n}`).join(' &nbsp; ')}</div>`;
document.querySelector('#size').onclick=e=>{e.target.textContent=document.body.classList.toggle('short')?'Tall phone':'Short phone'};
if(location.search.includes('short'))document.body.classList.add('short');
for(const [k,title,line] of LOOKS){
  const fig=document.createElement('figure');fig.innerHTML=`<figcaption><b>${k} · ${title}</b><span>${line}</span></figcaption><div class="ph ${k}"></div>`;g.append(fig);
  const ph=fig.querySelector('.ph'),s={paint:620,sold:{},on:0,pop:null};
  const W=S.wares,pill=()=>`<div class="pill"><img src="${I.paint}">${s.paint}</div>`,re=()=>`<button class="re" data-re="1">New stock ${pr(NEXT,s.paint)}</button>`,nib=`<img class="nib" src="${I.nib}">`;
  const card=(w,i)=>s.sold[i]?'<span class="card gap"></span>':`<button class="card" data-w="${i}" style="--c:${w.paint}"><span class="sp"><img src="${w.art}">${bf(w)}</span><b>${w.look}</b>${pr(w.price,s.paint)}</button>`;
  const V={
    A:()=>`<div class="hd"><div class="aw"></div><span class="sign">Shop</span><div class="top"></div>${nib}<button class="bx" data-box="1"><img class="b" src="${I.box}">${pr(100,s.paint)}</button>${pill()}</div><div class="row"><span class="out">Palettes</span>${re()}</div><div class="six">${W.map(card).join('')}</div>`,
    B(){const box=s.on==='box',w=W[s.on],own=!box&&s.sold[s.on];return `<div class="st sp" style="--c:${box?'#b98cf0':w.paint}"><div class="aw"></div><span class="sign">Shop</span>${pill()}<div class="big"><img src="${box?I.box:w.art}"></div>${box?`<h3>Essence Box</h3><div class="up">Essence of any element</div>`:`<h3>${w.look} ${w.hero}</h3>${up(w)}`}<button class="cta out" ${own||s.paint>=(box?100:w.price)?'':'disabled'} data-buy="${s.on}">${own?'Wear it now':`${box?'Open':'Buy'} · ${box?100:w.price} Paint`}</button></div><div class="eight"><button class="t ${box?'on':''}" data-on="box" style="--c:#b98cf0"><span class="sp bx"><img src="${I.box}"></span>${pr(100,s.paint)}</button>${W.map((w,i)=>s.sold[i]&&s.on!==i?'<span class="t gap"></span>':`<button class="t ${s.on===i?'on':''}" data-on="${i}" style="--c:${w.paint}"><span class="sp"><img src="${w.art}"></span>${s.sold[i]?'<span class="pr">✓</span>':pr(w.price,s.paint)}</button>`).join('')}<button class="t" data-re="1"><span class="w">New<br>stock</span>${pr(NEXT,s.paint)}</button></div>`},
    C(){const sh=(w,i)=>s.sold[i]?'<span></span>':`<button class="w" data-w="${i}" style="--c:${w.paint}"><span class="h"><img src="${w.art}"></span>${bf(w)}${pr(w.price,s.paint)}</button>`;return `<div class="hd"><div class="aw"></div><span class="sign">Shop</span>${re()}${pill()}</div><div class="sh"><div class="r">${W.slice(0,3).map(sh).join('')}</div><div class="r">${W.slice(3).map((w,i)=>sh(w,i+3)).join('')}</div></div><div class="ct">${nib}<button class="bx" data-box="1"><img class="b" src="${I.box}"><div>Essence Box${pr(100,s.paint)}</div></button></div>`}
  };
  const pop=()=>{if(s.pop===null)return '';if(s.pop==='spill')return `<div class="veil"><div class="pop"><div class="in"><span class="sp"><img src="${I.box}"></span><h3>+18 Fire &nbsp; +30 Water</h3></div></div></div>`;const box=s.pop==='box',w=W[s.pop],own=!box&&s.sold[s.pop];return `<div class="veil"><div class="pop"><div class="in"><span class="sp" ${box?'':`style="--c:${w.paint}"`}><img src="${box?I.box:w.art}"></span><h3>${box?'Essence Box':`${w.look} ${w.hero}`}</h3>${box?'Essence of any element':up(w)}</div><button class="cta out" ${own||s.paint>=(box?100:w.price)?'':'disabled'} data-buy="${s.pop}">${own?'Wear it now':`${box?'Open':'Buy'} · ${box?100:w.price} Paint`}</button></div></div>`};
  const draw=()=>{ph.innerHTML=`<div class="bd">${V[k]()}</div><div class="tabs">${['shop','party','camp','essence','book'].map(t=>`<span class="${t==='shop'?'on':''}"><img src="${I[t]}"></span>`).join('')}</div>${pop()}`};
  ph.onclick=e=>{const b=e.target.closest('button');if(!b){if(e.target.closest('.veil')){s.pop=null;draw()}return}const d=b.dataset;
    if(d.w)s.pop=+d.w;if(d.box)s.pop='box';if(d.on)s.on=d.on==='box'?'box':+d.on;
    if(d.re&&s.paint>=NEXT){s.paint-=NEXT;s.sold={}}
    if(d.buy){if(d.buy==='box'){s.paint-=100;s.pop='spill'}else if(s.sold[d.buy])s.pop=null;else{s.paint-=W[d.buy].price;s.sold[d.buy]=1}}
    draw()};
  if(new URLSearchParams(location.search).get('box')&&k==='B')s.on='box';
  draw();
}
