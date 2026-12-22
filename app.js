'use strict';
const $=s=>document.querySelector(s),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let S={players:[],matches:[],tours:[],live:null},db,view='home',q='',tid=null,lock;
const open=()=>new Promise((ok,ko)=>{const r=indexedDB.open('arena',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
const load=()=>new Promise((ok,ko)=>{const r=db.transaction('kv').objectStore('kv').get('state');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
function save(){const t=db.transaction('kv','readwrite');t.objectStore('kv').put(S,'state');t.onabort=t.onerror=()=>alert('Sauvegarde impossible. Exportez vos données.')}
const name=id=>esc(S.players.find(p=>p.id===id)?.name||'?'),team=a=>a.map(name).join(' + ');
function stats(){const r={};S.players.forEach(p=>r[p.id]={p,j:0,v:0,d:0,bp:0,bc:0,s:0,best:0});
 [...S.matches].sort((a,b)=>a.date-b.date).forEach(m=>['A','B'].forEach((k,i)=>m[k].forEach(id=>{const x=r[id];if(!x)return;const me=i?m.sb:m.sa,op=i?m.sa:m.sb;x.j++;x.bp+=me;x.bc+=op;if(me>op){x.v++;x.best=Math.max(x.best,++x.s)}else{x.d++;x.s=0}})));
 return Object.values(r).sort((a,b)=>b.v-a.v||(b.bp-b.bc)-(a.bp-a.bc)||b.bp-a.bp)}
const rate=x=>x.j?Math.round(100*x.v/x.j)+' %':'0 %';
const table=(h,rows)=>`<div class="card scroll"><table><tr>${h.map(c=>`<th>${c}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const btn=(a,label,id='',c='')=>`<button class="${c}" data-a="${a}" data-id="${esc(id)}">${label}</button>`;
const opts=()=>'<option value="">Joueur…</option>'+S.players.filter(p=>!p.off).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
const history=list=>table(['Date','Match','Score','Durée'],list.map(m=>[new Date(m.date).toLocaleString('fr-FR'),`${esc(m.name)} ${team(m.A)} contre ${team(m.B)}${m.tour?' (tournoi)':''}`,`${m.sa} - ${m.sb}`,m.dur?Math.floor(m.dur/60)+' min '+m.dur%60+' s':'saisie manuelle']));
const time=()=>{const l=S.live;return Math.floor((l.acc+(l.t0?Date.now()-l.t0:0))/1000)};
const no=m=>{alert(m);return false};
const dark=()=>document.documentElement.dataset.theme==='dark';
function setTheme(t){document.documentElement.dataset.theme=t;$('meta[name=theme-color]').content=t==='dark'?'#132246':'#e8f2ff';try{localStorage.setItem('theme',t)}catch{}}
let saved;try{saved=localStorage.getItem('theme')}catch{}
setTheme(saved||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
const views={
home(){const top=stats().filter(x=>!x.p.off&&x.j).slice(0,3);return `<div class="hero">${[8,28,72,92].map((x,i)=>`<div class="rod ${i%2?'o':''}" style="left:${x}%"><i></i><i></i>${i%3?'<i></i>':''}</div>`).join('')}<div><h1>Foosball Arena</h1><p>Qui prend la table ?</p><div class="row">${btn('nav','Démarrer un match','match','go')}${btn('nav','Créer un tournoi','tours')}</div></div></div><div class="tiles">${[['Joueurs',S.players.filter(p=>!p.off).length],['Matchs',S.matches.length],['Tournois',S.tours.length]].map(([l,n])=>`<div class="card"><b>${n}</b>${l}</div>`).join('')}</div><h2>Podium</h2>${top.length?`<div class="grid">${top.map((x,i)=>`<div class="card"><h2>${['🥇','🥈','🥉'][i]} ${esc(x.p.name)}</h2>${x.v} victoires, ${rate(x)}</div>`).join('')}</div>`:'<div class="card">Jouez un premier match pour ouvrir le podium.</div>'}<h2>Derniers résultats</h2>${history(S.matches.slice(-5).reverse())}`},
players(){return `<h2>Joueurs</h2><div class="row"><input id="new" placeholder="Pseudo" maxlength="24">${btn('add','Ajouter','','go')}<input id="q" placeholder="Rechercher" value="${esc(q)}"></div><div class="grid">${stats().filter(x=>!x.p.off&&x.p.name.toLowerCase().includes(q.toLowerCase())).map(x=>`<div class="card"><h2>${esc(x.p.name)}</h2>Inscrit le ${new Date(x.p.date).toLocaleDateString('fr-FR')}<br>${x.j} matchs, ${x.v} victoires, ${x.d} défaites, ${rate(x)}<br>Buts : ${x.bp} pour, ${x.bc} contre. Meilleure série : ${x.best}<div class="row">${btn('edit','Modifier',x.p.id)}${btn('del','Supprimer',x.p.id,'bad')}</div></div>`).join('')}</div>`},
rank(n){return table(['#','Joueur','J','V','D','Buts +','Buts −','Diff.','Victoires','Série en cours'],stats().filter(x=>!x.p.off).slice(0,n||999).map((x,i)=>[i+1,esc(x.p.name),x.j,x.v,x.d,x.bp,x.bc,x.bp-x.bc,rate(x),x.s]))},
match(){const l=S.live;if(!l)return `<h2>Nouveau match</h2><div class="card"><div class="row">Équipe 1 <select id="a1">${opts()}</select><select id="a2">${opts()}</select></div><div class="row">Équipe 2 <select id="b1">${opts()}</select><select id="b2">${opts()}</select></div><p>En 1 contre 1, laissez le second choix vide.</p><div class="row">Buts pour gagner <input id="target" type="number" min="1" max="99" value="10"><input id="mname" placeholder="Nom (facultatif)"></div><div class="row">${btn('start','Lancer le match','','go')}</div><h2>Ou saisir un résultat terminé</h2><div class="row"><input id="sa" type="number" min="0" placeholder="Score 1"><input id="sb" type="number" min="0" placeholder="Score 2">${btn('manual','Enregistrer le résultat')}</div></div>`;
 const over=l.sa>=l.target||l.sb>=l.target,side=(t,s,k)=>`<div class="card team"><h2>${team(t)}</h2><div class="score">${s}</div><div class="row" style="justify-content:center"><button data-a="pt" data-id="${k},-1">−1</button><button class="go" data-a="pt" data-id="${k},1" ${over||!l.t0?'disabled':''}>+1</button></div></div>`;
 return `<div class="row">${esc(l.name)} Premier à ${l.target}. <b id="clock"></b>${l.t0?'':' En pause'}</div><div class="board">${side(l.A,l.sa,'sa')}${side(l.B,l.sb,'sb')}</div><div class="row">${over?btn('end','Valider le résultat','','go'):btn('pause',l.t0?'Pause':'Reprendre')}${btn('cancel','Annuler le match','','bad')}</div>`},
history(){const f=q.toLowerCase();return `<h2>Historique</h2><input id="q" placeholder="Joueur ou nom du match" value="${esc(q)}">${history([...S.matches].reverse().filter(m=>(m.name+[...m.A,...m.B].map(i=>S.players.find(p=>p.id===i)?.name).join(' ')).toLowerCase().includes(f)))}`},
tours(){const t=S.tours.find(x=>x.id===tid);if(!t)return `<h2>Tournois 1 contre 1</h2><div class="card"><div class="row"><input id="tname" placeholder="Nom du tournoi"><select id="type"><option value="ko">Élimination directe</option><option value="league">Championnat</option></select><input id="target" type="number" min="1" value="10" aria-label="Buts pour gagner"></div><div class="row">${S.players.filter(p=>!p.off).map(p=>`<label class="btn"><input type="checkbox" name="tp" value="${esc(p.id)}" style="min-height:0"> ${esc(p.name)}</label>`).join('')}</div>${btn('mk','Créer le tournoi','','go')}</div>${S.tours.map(x=>`<div class="row">${btn('show',esc(x.name),x.id)}${btn('deltour','Supprimer',x.id,'bad')}</div>`).join('')}`;
 const pts={};t.ids.forEach(i=>pts[i]={i,p:0,d:0,bp:0});
 S.matches.filter(m=>m.tour===t.id).forEach(m=>[[m.A[0],m.sa,m.sb],[m.B[0],m.sb,m.sa]].forEach(([i,a,b])=>{const x=pts[i];x.p+=a>b?3:0;x.d+=a-b;x.bp+=a}));
 const champ=t.type==='ko'&&t.rounds.at(-1).length===1?t.rounds.at(-1)[0].w:null;
 return `<div class="row">${btn('show','Tous les tournois')}</div><h2>${esc(t.name)}</h2>${champ?`<h1>Champion : ${name(champ)}</h1>`:''}${t.type==='league'?table(['#','Joueur','Pts','Diff.','Buts'],Object.values(pts).sort((a,b)=>b.p-a.p||b.d-a.d||b.bp-a.bp).map((x,n)=>[n+1,name(x.i),x.p,x.d,x.bp])):''}<div class="grid">${t.rounds.map((r,ri)=>`<div class="card"><h2>${t.type==='league'?'Rencontres':({1:'Finale',2:'Demi-finales',4:'Quarts',8:'Huitièmes'}[r.length]||'Tour '+(ri+1))}</h2>${r.map((g,gi)=>`<div class="row">${name(g.a)} ${g.b?'contre '+name(g.b):'(exempté)'} ${g.w?(g.b?'<b>Vainqueur : '+name(g.w)+'</b>':''):btn('play','Jouer',ri+','+gi,'go')}</div>`).join('')}</div>`).join('')}</div>`},
data(){return `<h2>Données</h2><div class="card"><p>Tout est stocké sur cette tablette. Effacer les données de Chrome supprime tout : exportez souvent.</p><div class="row">${btn('export','Exporter (JSON)','','go')}<label class="btn">Importer <input type="file" id="imp" accept=".json"></label>${btn('demo','Ajouter 4 joueurs de démo')}${btn('kiosk','Plein écran borne')}</div></div>`}};
function render(){$('#nav').innerHTML=Object.entries({home:'Accueil',match:'Match',players:'Joueurs',tours:'Tournois',rank:'Classement',history:'Historique',data:'Données'}).map(([k,v])=>btn('nav',v,k,k===view?'on':'')).join('')+btn('theme',dark()?'☀️ Jour':'🌙 Nuit');$('#app').innerHTML=views[view]();tick()}
function tick(){const c=$('#clock');if(c&&S.live){const s=time();c.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}}
function pick(){const A=[$('#a1').value,$('#a2').value].filter(Boolean),B=[$('#b1').value,$('#b2').value].filter(Boolean),all=[...A,...B],target=+$('#target').value;
 if(!A.length||A.length!==B.length||new Set(all).size!==all.length)return no('Choisissez 1 contre 1 ou 2 contre 2, sans doublon.');
 if(!Number.isInteger(target)||target<1)return no('Nombre de buts invalide.');return{A,B,target,name:$('#mname').value.trim()}}
const valid=(a,b,t)=>Number.isInteger(a)&&Number.isInteger(b)&&Math.min(a,b)>=0&&Math.max(a,b)===t&&a!==b;
function record(m){S.matches.push(m);const t=S.tours.find(x=>x.id===m.tour);if(!t)return;const g=t.rounds[m.ri][m.gi];g.w=m.sa>m.sb?g.a:g.b;const r=t.rounds.at(-1);
 if(t.type==='ko'&&r.length>1&&r.every(x=>x.w))t.rounds.push(Array.from({length:r.length/2},(_,i)=>({a:r[2*i].w,b:r[2*i+1].w})))}
function make(){const ids=[...document.querySelectorAll('[name=tp]:checked')].map(x=>x.value),type=$('#type').value,target=+$('#target').value;
 if(ids.length<(type==='ko'?2:3)||!(Number.isInteger(target)&&target>0))return no('Il faut assez de joueurs (2 en élimination, 3 en championnat) et un nombre de buts valide.');
 for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 let first=[];if(type==='league')ids.forEach((a,i)=>ids.slice(i+1).forEach(b=>first.push({a,b})));
 else{const size=2**Math.ceil(Math.log2(ids.length)),byes=size-ids.length;let k=0;for(let i=0;i<size/2;i++){const a=ids[k++],b=i<byes?null:ids[k++];first.push(b?{a,b}:{a,b,w:a})}}
 const t={id:uid(),name:$('#tname').value.trim()||'Tournoi',type,target,ids,rounds:[first],date:Date.now()};S.tours.push(t);tid=t.id}
const busy=()=>S.live&&(alert('Terminez ou annulez d’abord le match en cours.'),view='match',true);
const acts={
theme(){setTheme(dark()?'light':'dark')},
nav(id){view=id;q=''},
add(){const n=$('#new').value.trim();if(!n)return;if(S.players.some(p=>!p.off&&p.name.toLowerCase()===n.toLowerCase()))return no('Ce pseudo existe déjà.');S.players.push({id:uid(),name:n,date:Date.now()})},
edit(id){const p=S.players.find(p=>p.id===id),n=prompt('Nouveau pseudo',p.name)?.trim();if(n)p.name=n},
del(id){if(S.live&&[...S.live.A,...S.live.B].includes(id)||S.tours.some(t=>t.ids.includes(id)))return no('Ce joueur est dans un match en cours ou un tournoi.');if(confirm('Supprimer ce joueur ? Ses anciens matchs restent dans l’historique.'))S.players.find(p=>p.id===id).off=true},
start(){const m=pick();if(!m)return false;S.live={...m,sa:0,sb:0,acc:0,t0:Date.now()};wake()},
manual(){const m=pick();if(!m)return false;const sa=$('#sa').value===''?NaN:+$('#sa').value,sb=$('#sb').value===''?NaN:+$('#sb').value;if(!valid(sa,sb,m.target))return no('Le vainqueur doit avoir exactement le nombre de buts prévu, le perdant moins.');record({...m,id:uid(),sa,sb,date:Date.now(),dur:0});view='history'},
pt(v){const[k,d]=v.split(',');S.live[k]=Math.max(0,Math.min(S.live.target,S.live[k]+ +d))},
pause(){const l=S.live;if(l.t0){l.acc+=Date.now()-l.t0;l.t0=null}else l.t0=Date.now()},
end(){const l=S.live;if(!valid(l.sa,l.sb,l.target))return;const{acc,t0,...m}=l;record({...m,id:uid(),date:Date.now(),dur:time()});S.live=null;view=m.tour?'tours':'home'},
cancel(){if(confirm('Annuler ce match sans l’enregistrer ?'))S.live=null},
mk:make,show(id){tid=id},
deltour(id){if(S.live?.tour===id)return no('Un match de ce tournoi est en cours.');if(confirm('Supprimer ce tournoi ? Les matchs restent dans l’historique.'))S.tours=S.tours.filter(t=>t.id!==id)},
play(v){if(busy())return;const[ri,gi]=v.split(',').map(Number),t=S.tours.find(x=>x.id===tid),g=t.rounds[ri][gi];S.live={A:[g.a],B:[g.b],target:t.target,name:t.name,tour:t.id,ri,gi,sa:0,sb:0,acc:0,t0:Date.now()};view='match';wake()},
export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='arena-'+new Date().toISOString().slice(0,10)+'.json';a.click()},
demo(){['Alex','Sam','Lina','Noé'].forEach(n=>S.players.some(p=>p.name===n)||S.players.push({id:uid(),name:n,date:Date.now()}))},
kiosk(){document.documentElement.requestFullscreen?.();wake()}};
async function wake(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const k=view+tid+dark();if(acts[b.dataset.a](b.dataset.id)===false)return;save();if(k!==view+tid+dark()&&document.startViewTransition){document.startViewTransition(render);scrollTo(0,0)}else render()});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;const p=e.target.selectionStart;render();$('#q').focus();$('#q').setSelectionRange(p,p)}});
document.addEventListener('change',async e=>{if(e.target.id!=='imp')return;try{const d=JSON.parse(await e.target.files[0].text());if(!['players','matches','tours'].every(k=>Array.isArray(d[k])))throw 0;if(confirm('Remplacer TOUTES les données actuelles ?')){S=d;save();render()}}catch{alert('Fichier de sauvegarde invalide.')}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.live)wake()});
open().then(async d=>{db=d;S=await load()||S;navigator.storage?.persist?.();setInterval(tick,500);render()}).catch(()=>$('#app').textContent='Impossible d’ouvrir la base de données. Ne videz rien : rechargez la page.');
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
