'use strict';
const data = globalThis.RADAR;
const $ = id => document.getElementById(id);
const money = n => '$' + (n >= 1e9 ? (n/1e9).toFixed(2)+'B' : n >= 1e6 ? (n/1e6).toFixed(1)+'M' : Math.round(n).toLocaleString('en-US'));
const node = (tag,text,cls) => { const e=document.createElement(tag); if(text !== undefined)e.textContent=text; if(cls)e.className=cls; return e; };
$('date').textContent=data.as_of;
$('total').textContent=data.board_size;
$('watch').textContent=data.watchlist_size+'/'+data.watchlist_size;
$('early').textContent=data.early_size;
$('source').textContent='Source: '+data.source;
for(const [id,values] of [['category',data.rows.map(r=>r.category??'Unclassified')],['chain',data.rows.flatMap(r=>r.chains)]]){
  for(const value of [...new Set(values)].sort()){const o=node('option',value);o.value=value;$(id).append(o);}
}
function showDetail(r){
  const b=$('detail-body');b.replaceChildren();
  const title=node('h2',r.name);title.id='detail-title';b.append(title,node('p',`#${r.rank} / ${r.category??'Unclassified'} / ${r.chains.join(', ')||'Chain unknown'}`));
  const s=node('section',undefined,'scenario');s.append(node('span','CENTRAL IMPLIED MARKET-CAP SCENARIO'),node('strong',money(r.implied_value_usd)),node('p',`${money(r.scenario_low_usd)} - ${money(r.scenario_high_usd)} sensitivity range`),node('small','Not a token price, FDV, personal reward estimate or promised return.'));b.append(s);
  b.append(node('h3','01 / Why this rank'),node('p',r.explanation),node('p',`${r.confidence} (${r.confidence_score}/95 completeness points). This is not a probability or safety score.`));
  const e=r.evidence;b.append(node('h3','02 / Evidence ledger'),node('p',`Snapshot TVL ${money(r.tvl_usd)}. Seven-day change: ${r.change_7d === null ? 'unknown' : r.change_7d+'%'}. Tracking age: ${r.age_days === null ? 'unknown' : r.age_days+' days'}.`),node('pre',`Peer mode: ${e.mode}\nCategory peers: ${e.category_peer_count}; used: ${e.peer_count}\nWinsor bounds: ${e.winsor_low.toFixed(4)} - ${e.winsor_high.toFixed(4)}x\nMedian multiple: ${e.median_multiple.toFixed(4)}x\nEvidence haircut: ${e.haircut.toFixed(3)}\nMomentum factor: ${e.momentum.toFixed(3)}`));
  const peers=node('details');peers.append(node('summary','Inspect comparable protocol slugs'),node('p',e.peer_slugs.join(', ')||'No empirical peer set; policy assumptions only.'));b.append(peers);
  b.append(node('h3','03 / No-spend farm research plan'));const list=node('ol');r.farm_steps.forEach(step=>list.append(node('li',step)));b.append(list);
  b.append(node('h3','04 / What could invalidate the thesis'));const risks=node('ul');r.risks.forEach(risk=>risks.append(node('li',risk)));b.append(risks);
  if(!$('detail').open)$('detail').showModal();$('detail').scrollTop=0;
}
function render(){
  const query=$('search').value.trim().toLowerCase(), cat=$('category').value, chain=$('chain').value,scope=$('scope').value;
  const rows=data.rows.filter(r=>(!query||(r.name+' '+r.slug).toLowerCase().includes(query))&&(!cat||(r.category??'Unclassified')===cat)&&(!chain||r.chains.includes(chain))&&(!scope||(scope==='watch'?r.watchlist:!r.watchlist)));
  $('results').textContent=rows.length+' of '+data.board_size+' candidates';$('empty').hidden=rows.length>0;
  const frag=document.createDocumentFragment();
  for(const r of rows){const tr=node('tr');const identity=node('td');const button=node('button',r.name,'protocol');button.type='button';button.addEventListener('click',()=>showDetail(r));identity.append(node('span',String(r.rank).padStart(3,'0'),'rank'),button,node('small',r.watchlist?'WATCHLIST / $50M+ FLOOR':'BEYOND THE FLOOR / RESEARCH LEAD'));
    const category=node('td',r.category??'Unclassified');category.append(node('small',r.chains.slice(0,2).join(', ')+(r.chains.length>2?` +${r.chains.length-2}`:'')));
    const tvl=node('td',money(r.tvl_usd));tvl.append(node('small',r.change_7d===null?'7d unknown':`${r.change_7d>0?'+':''}${r.change_7d.toFixed(1)}% / 7d`));
    const value=node('td');value.append(node('strong',money(r.implied_value_usd)),node('small',`${money(r.scenario_low_usd)} - ${money(r.scenario_high_usd)}`));
    const evidence=node('td');evidence.append(node('span',r.confidence,'badge'+(r.confidence_score<45?' thin':'')),node('small',`${r.evidence.mode} / n=${r.evidence.peer_count}`));tr.append(identity,category,tvl,value,evidence);frag.append(tr);
  }$('rows').replaceChildren(frag);
}
for(const id of ['search','category','chain','scope'])$(id).addEventListener('input',render);
document.querySelector('form').addEventListener('submit',e=>e.preventDefault());
document.querySelector('form').addEventListener('reset',()=>setTimeout(render,0));
$('close').addEventListener('click',()=>$('detail').close());
render();
