
(function(){
const root=document.getElementById('playoffs'), regular=document.getElementById('regular'), nav=document.getElementById('regularNav');
function tab(p){regular.hidden=p;nav.hidden=p;root.hidden=!p;document.querySelectorAll('[data-season-tab]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.seasonTab===(p?'playoffs':'regular')));b.classList.toggle('active',b.dataset.seasonTab===(p?'playoffs':'regular'));});if(p)requestAnimationFrame(drawPaths);if(!p)requestAnimationFrame(()=>{if(typeof matchupChart!=='undefined')matchupChart?.resize();if(typeof trendChart!=='undefined')trendChart?.resize();});}
document.querySelectorAll('[data-season-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.seasonTab==='playoffs'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function drawPaths(){
if(root.hidden||!root.classList.contains('po-bracket'))return;
for(const grid of root.querySelectorAll('.po-grid')){
if(!grid._routes)continue;
grid.querySelector('.po-paths')?.remove();
const cards=[...grid.querySelectorAll('.po-match')];
// Align later rounds using actual card centers, not fixed CSS offsets.
const center=c=>c.getBoundingClientRect().top+c.getBoundingClientRect().height/2;
const align=(c,y)=>{c.style.marginTop='0px';c.style.marginTop=Math.max(0,y-center(c))+'px';};
if(grid.classList.contains('po-champ')){align(cards[2],center(cards[0]));align(cards[3],center(cards[1]));align(cards[4],(center(cards[2])+center(cards[3]))/2);}else{align(cards[2],(center(cards[0])+center(cards[1]))/2);align(cards[3],(center(cards[2])+center(cards[1]))/2);}
const box=grid.getBoundingClientRect();
if(!box.width)continue;
const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','po-paths');svg.setAttribute('viewBox','0 0 '+box.width+' '+box.height);svg.setAttribute('aria-hidden','true');
for(const [from,to,kind] of grid._routes){
const a=cards[from].getBoundingClientRect(),b=cards[to].getBoundingClientRect();
const targetRows=cards[to].querySelectorAll('.po-team');
const slot=grid.classList.contains('po-toilet')?(from===0||from===2?0:1):(to===4?(from===2?0:1):1);
const row=targetRows[slot].getBoundingClientRect();
const x=a.right-box.left,y=a.top+a.height/2-box.top,X=b.left-box.left,Y=row.top+row.height/2-box.top;
const path=document.createElementNS(svg.namespaceURI,'path');
let route;
if(grid.classList.contains('po-toilet')&&from===1&&to===3){const bottom=Math.max(...cards.map(c=>c.getBoundingClientRect().bottom-box.top))+18;route='M '+x+' '+(y+14)+' H '+(x+18)+' V '+bottom+' H '+(X-18)+' V '+Y+' H '+X;}
else {const mid=x+(X-x)*(kind==='loss'?0.65:0.35);route='M '+x+' '+y+' H '+mid+' V '+Y+' H '+X;}
path.setAttribute('d',route);path.setAttribute('class','po-route '+kind);svg.append(path);
}
grid.prepend(svg);
}
}
function render(d){
if(d.sync.finalizedThroughWeek!==14){root.textContent='Playoff seeds will appear once Week 14 is finalized.';return;}
const seeds=[null,...[...d.standings].sort((a,b)=>b.totalVP-a.totalVP||b.pointsFor-a.pointsFor)];
if(seeds.slice(1).some((t,i)=>i>0&&t.totalVP===seeds[i].totalVP&&t.pointsFor===seeds[i].pointsFor)){root.textContent='Identical VP and PF: playoff seeding requires league confirmation.';return;}
const score=(w,s)=>{if(!s)return null;const rows=(d.playoffScores?.[w]||[]).filter(r=>r.teamId===seeds[s].teamId);return rows.length===1&&Number.isFinite(rows[0].points)?rows[0].points:null;};
function match(w,a,b,label,pa='TBD',pb='TBD'){
const x=score(w,a),y=score(w,b),final=Number(d.sync.espnLatestScoringPeriod)>w&&Number(d.sync.espnCurrentMatchupPeriod)>w;
const ready=!!(a&&b&&x!==null&&y!==null&&final),win=ready&&x!==y?(x>y?a:b):null,lose=win?(win===a?b:a):null;
function row(s,v,p){const t=seeds[s];return '<div class="po-team '+(win===s&&s?'po-win':lose===s&&s?'po-loss':'')+'">'+(t?'<span class="po-seed">#'+s+'</span>'+teamLogoHTML(t)+'<span>'+esc(t.teamName)+'</span>':'<span>'+esc(p)+'</span>')+'<strong>'+ (v===null?'—':fmtNumber(v))+'</strong></div>';}
return {win,lose,html:'<article class="panel po-match"><small>'+esc(label)+'</small>'+row(a,x,pa)+row(b,y,pb)+'<small>'+ (ready?(win?'Final':'Tiebreaker Pending'):a&&b&&x!==null&&y!==null?'Provisional scores':'Awaiting matchup / scores')+'</small></article>'};
}
const a=match(15,3,6,'Quarterfinal 1'),b=match(15,4,5,'Quarterfinal 2'),both=a.win&&b.win;
const c=match(16,1,both?Math.max(a.win,b.win):null,'Semifinal 1','', 'Lowest surviving seed'),e=match(16,2,both?Math.min(a.win,b.win):null,'Semifinal 2','','Other surviving seed'),f=match(17,c.win,e.win,'Championship','Winner SF1','Winner SF2');
const g=match(15,7,8,'Safety game'),h=match(15,9,10,'Elimination game'),i=match(16,g.lose,h.win,'Second chance','Loser 7/8','Winner 9/10'),j=match(17,i.lose,h.lose,'Toilet Bowl','Loser Round 2','Loser 9/10');
const name=s=>s?'#'+s+' '+esc(seeds[s].teamName):'TBD';
const note=(s,txt)=>'<p class="po-note">'+txt+': '+name(s)+'</p>';
const col=(w,html)=>'<div class="po-round"><h3>Week '+w+'</h3>'+html+'</div>';
root.innerHTML='<div class="section-heading"><div><p class="eyebrow">POSTSEASON · 2026</p><h2>Playoffs</h2><p class="section-subtitle">Seeds locked by regular-season VP, then PF. Scores update on ESPN sync; advancement waits for completed weeks.</p></div></div>'+
'<div class="po-view-toggle" role="group" aria-label="Playoff layout"><button type="button" data-po-view="bracket" aria-pressed="true">Bracket</button><button type="button" data-po-view="cards" aria-pressed="false">Stacked cards</button></div><h2>🏆 Championship bracket</h2><div class="po-scroll"><div class="po-grid po-champ">'+col(15,a.html+b.html+note(1,'Bye')+note(2,'Bye'))+col(16,c.html+e.html)+col(17,f.html+note(f.win,'Champion'))+'</div></div>'+
'<h2>🚽 Toilet Bowl bracket</h2><div class="po-scroll"><div class="po-grid po-toilet">'+col(15,g.html+h.html+note(g.win,'Safe'))+col(16,i.html+note(i.win,'Safe')+note(h.lose,'Bye · advances to Toilet Bowl'))+col(17,j.html+note(j.win,'Safe')+note(j.lose,'Toilet Bowl loser'))+'</div></div>'+
'<p class="section-subtitle">Green lines = winner advances; red lines = loser advances; dashed gray = pending reseeding. Green/red team text = matchup result. Championship losers are eliminated. Toilet Bowl advancement follows the custom league rules, not ESPN bracket pairings. Exact ties remain pending.</p>';
root.classList.add('po-bracket');
const champ=root.querySelector('.po-champ'), toilet=root.querySelector('.po-toilet');
champ._routes=both?[[0,a.win===Math.max(a.win,b.win)?2:3,'win'],[1,b.win===Math.max(a.win,b.win)?2:3,'win'],[2,4,'win'],[3,4,'win']]:[[0,2,'pending'],[0,3,'pending'],[1,2,'pending'],[1,3,'pending'],[2,4,'win'],[3,4,'win']];
toilet._routes=[[0,2,'loss'],[1,2,'win'],[1,3,'loss'],[2,3,'loss']];
for(const grid of [champ,toilet]){const observer=new ResizeObserver(drawPaths);observer.observe(grid);}
requestAnimationFrame(drawPaths);
root.querySelectorAll('[data-po-view]').forEach(btn=>btn.onclick=()=>{root.classList.toggle('po-bracket',btn.dataset.poView==='bracket');root.querySelectorAll('[data-po-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));if(btn.dataset.poView==='cards')root.querySelectorAll('.po-match').forEach(c=>c.style.marginTop='');requestAnimationFrame(drawPaths);});
}
fetch('./data/processed/2026.json?v='+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(d=>{render(d);tab(d.sync.finalizedThroughWeek===14);}).catch(()=>{root.textContent='Unable to load playoff data. Please refresh.';});
})();
