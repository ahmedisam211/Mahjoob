const D=window.DATA,API=CONFIG.API,$=s=>document.querySelector(s),app=$('#app'),q=$('#q');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const fold=c=>/[\u064B-\u065F\u0670\u0640]/.test(c)?'':({'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ة':'ه','ى':'ي'}[c]||c.toLowerCase());
const norm=s=>[...String(s??'')].map(fold).join('');
function mark(text,term){const n=norm(term).trim();if(!n)return esc(text);let flat='',map=[];
 for(let i=0;i<text.length;i++){const f=fold(text[i]);if(f){flat+=f;map.push(i)}}
 let out='',last=0,at=flat.indexOf(n);
 while(at>-1){const a=map[at];let b=map[at+n.length-1]+1;while(b<text.length&&!fold(text[b]))b++;
  out+=esc(text.slice(last,a))+'<mark>'+esc(text.slice(a,b))+'</mark>';last=b;at=flat.indexOf(n,at+n.length)}
 return out+esc(text.slice(last))}
const diwan=id=>D.diwans.find(d=>d.id==id)||{title_ar:'غير مصنف',cover_color:'#888'};
const poem=id=>D.poems.find(p=>p.id==id);
const linked=id=>D.media.filter(m=>m.poem_id==id);
const badge=d=>`<span class="badge" style="border-color:${esc(d.cover_color)}">${esc(d.title_ar)}</span>`;
function card(p,term=''){const lines=p.full_text.split('\n').filter(Boolean);let i=term?lines.findIndex(l=>norm(l).includes(norm(term))):0;i=Math.max(i,0);
 const m=linked(p.id);return `<a class="card" href="#poem/${+p.id}"><h3>${mark(p.title_ar,term)}</h3>${badge(diwan(p.diwan_id))}<small>${esc(p.theme_tags.join('، '))}</small>
 <p class="verse">${mark(lines.slice(i,i+2).join('\n'),term)}</p>${m.some(x=>x.type=='song')?'🎵 أغنية ':''}${m.some(x=>x.type=='recording')?'🎙️ تسجيل':''}</a>`}
const mcard=m=>`<div class="card"><h3>${esc(m.title_ar)}</h3><p>${m.type=='song'?'أغنية':'إلقاء شعري'}<br>المؤدي: ${esc(m.performer_ar)}${m.composer_ar?'<br>الملحن: '+esc(m.composer_ar):''}<br>السنة: ${esc(m.year)}</p>
 <button data-play="${+m.id}">▶ تشغيل</button> ${poem(m.poem_id)?`<a href="#poem/${+m.poem_id}">القصيدة الكاملة</a>`:''}</div>`;
const grid=(a,f,empty='لا توجد نتائج. جرّب كلمة أخرى أو غيّر التصفية.')=>a.length?`<div class="grid">${a.map(x=>f(x)).join('')}</div>`:`<p>${empty}</p>`;
const opts=(all,list)=>`<option value="">${all}</option>`+[...new Set(list.filter(Boolean))].map(v=>`<option>${esc(v)}</option>`).join('');
function search(t){const n=norm(t).trim(),has=(...a)=>norm(a.join(' ')).includes(n);
 const ps=D.poems.filter(p=>has(p.title_ar,p.full_text,diwan(p.diwan_id).title_ar,...p.theme_tags));
 const ms=D.media.filter(m=>has(m.title_ar,m.performer_ar,m.composer_ar)||ps.some(p=>p.id==m.poem_id));
 app.innerHTML=`<h2>القصائد (${ps.length})</h2>${grid(ps,p=>card(p,t))}<h2>التسجيلات والأغاني (${ms.length})</h2>${grid(ms,mcard)}`}
function filters(html,draw){app.innerHTML=`<div class="row" id="f">${html}</div><div id="list"></div>`;$('#f').onchange=draw;draw()}
const views={
 home(){app.innerHTML=`<h1>محجوب شريف<br>شاعر الشعب</h1><p>أرشيف رقمي لقصائد الشاعر السوداني (1948–2014) وتسجيلاته والأغاني المأخوذة من شعره. المحتوى الحالي تجريبي.</p>
 <h2>قصائد مختارة</h2>${grid(D.poems.slice(0,3),p=>card(p))}<h2>الدواوين</h2><div class="row">${D.diwans.map(d=>`<a class="card" href="#poems/${+d.id}">${badge(d)}</a>`).join('')}</div><a href="#media">استمع إلى التسجيلات والأغاني</a>`},
 poems(id){filters(`<select id="d" aria-label="الديوان"><option value="">كل الدواوين</option>${D.diwans.map(d=>`<option value="${+d.id}">${esc(d.title_ar)}</option>`)}</select><select id="t" aria-label="الموضوع">${opts('كل الموضوعات',D.poems.flatMap(p=>p.theme_tags))}</select>
 <select id="s" aria-label="الترتيب"><option value="a">أبجدياً</option><option value="d">حسب الديوان</option><option value="y">حسب السنة</option><option value="m">لها أغنية أو تسجيل أولاً</option></select>`,()=>{
 const by={a:(a,b)=>a.title_ar.localeCompare(b.title_ar,'ar'),d:(a,b)=>a.diwan_id-b.diwan_id,y:(a,b)=>a.year-b.year,m:(a,b)=>linked(b.id).length-linked(a.id).length};
 $('#list').innerHTML=grid(D.poems.filter(p=>(!$('#d').value||p.diwan_id==$('#d').value)&&(!$('#t').value||p.theme_tags.includes($('#t').value))).sort(by[$('#s').value]),p=>card(p))});if(id){$('#d').value=id;$('#f').onchange()}},
 media(){filters(`<select id="k" aria-label="النوع"><option value="">كل الأنواع</option><option value="recording">إلقاء شعري</option><option value="song">أغنية</option></select><select id="a" aria-label="المؤدي">${opts('كل المؤدين',D.media.map(m=>m.performer_ar))}</select>
 <select id="c" aria-label="الملحن">${opts('كل الملحنين',D.media.map(m=>m.composer_ar))}</select><select id="d" aria-label="الديوان">${opts('كل الدواوين',D.diwans.map(d=>d.title_ar))}</select>`,()=>{const v=i=>$('#'+i).value;
 $('#list').innerHTML=grid(D.media.filter(m=>(!v('k')||m.type==v('k'))&&(!v('a')||m.performer_ar==v('a'))&&(!v('c')||m.composer_ar==v('c'))&&(!v('d')||diwan(poem(m.poem_id)?.diwan_id).title_ar==v('d'))),mcard)})},
 poem(id){const p=poem(id);if(!p)return app.innerHTML='<p>القصيدة غير موجودة.</p>';const d=diwan(p.diwan_id);
 app.innerHTML=`<p><a href="#poems/${+p.diwan_id}">${esc(d.title_ar)}</a> / ${esc(p.title_ar)}</p><h1>${esc(p.title_ar)}</h1><div class="row"><button data-size=".15">A+</button><button data-size="-.15">A-</button><button id="copy">نسخ القصيدة</button><button id="share">مشاركة</button></div>
 <div class="verse">${esc(p.full_text)}</div>${p.context_story?`<details class="card"><summary>قصة القصيدة</summary>${esc(p.context_story)}</details>`:''}
 ${p.glossary?.length?`<details class="card"><summary>معاني الكلمات</summary>${p.glossary.map(g=>`<p><b>${esc(g[0])}</b>: ${esc(g[1])}</p>`).join('')}</details>`:''}<h2>تسجيلات وأغانٍ</h2>${grid(linked(p.id),mcard,'لا يوجد تسجيل لهذه القصيدة بعد. يمكنك المساهمة به.')}`;
 const say=(b,t)=>navigator.clipboard.writeText(t).then(()=>b.textContent='تم النسخ',()=>b.textContent='تعذّر النسخ');
 $('#copy').onclick=e=>say(e.target,p.title_ar+'\n\n'+p.full_text);$('#share').onclick=e=>navigator.share?navigator.share({title:p.title_ar,url:location.href}).catch(()=>{}):say(e.target,location.href)},
 submit(){app.innerHTML=`<h2>ساهم في الأرشيف</h2><p>تُراجَع كل مساهمة قبل نشرها.</p><form id="sf"><select name="type" aria-label="نوع المساهمة"><option value="poem">نص قصيدة</option><option value="media">تسجيل أو أغنية</option><option value="correction">تصحيح أو معلومة</option></select>
 <input name="title" placeholder="العنوان أو القصيدة المرتبطة" required maxlength="200"><input name="source" placeholder="المؤدي أو المصدر" maxlength="200"><input name="external_url" type="url" placeholder="رابط خارجي (يوتيوب، ساوندكلاود...)"><textarea name="content_text" rows="6" placeholder="أو اكتب النص هنا" maxlength="10000"></textarea>
 <input name="submitter_name" placeholder="اسمك (اختياري)" maxlength="100"><input name="submitter_email" type="email" placeholder="بريدك (اختياري)"><div id="ts"></div><button>إرسال للمراجعة</button><p id="msg" role="status"></p></form>`;
 if(CONFIG.TURNSTILE_KEY&&window.turnstile)turnstile.render('#ts',{sitekey:CONFIG.TURNSTILE_KEY});
 $('#sf').onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.target));b.captcha=b['cf-turnstile-response']||'';
 try{await call('/api/submissions',{method:'POST',body:JSON.stringify(b)});e.target.reset();$('#msg').textContent='وصلت مساهمتك وهي قيد المراجعة.'}catch{$('#msg').textContent='تعذّر الإرسال. تأكد من إدخال نص أو رابط موثوق ثم حاول لاحقاً.'}}},
 async admin(){const key=sessionStorage.k||'';app.innerHTML=`<h2>المراجعة</h2><form id="lg"><input type="password" id="key" placeholder="رمز المشرف" required><button>دخول</button></form><div id="list" class="col"></div>`;
 $('#lg').onsubmit=e=>{e.preventDefault();sessionStorage.k=$('#key').value;views.admin()};if(!key)return;const auth={Authorization:'Bearer '+key};
 try{const rows=await call('/api/admin/submissions',{headers:auth});$('#list').innerHTML=rows.length?'':'لا توجد مساهمات معلقة.';
 rows.forEach(s=>{const el=document.createElement('div');el.className='card col';
 const draft=s.type=='media'?{type:'recording',title_ar:s.title,poem_id:null,performer_ar:s.source,composer_ar:'',year:null,source_type:'youtube',media_url:s.external_url}:{title_ar:s.title,diwan_id:1,theme_tags:[],year:null,full_text:s.content_text};
 el.innerHTML=`<pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(JSON.stringify(s,null,1))}</pre><textarea rows="8" dir="ltr">${esc(JSON.stringify(draft,null,1))}</textarea><div><button>اعتماد</button> <button>رفض</button></div>`;
 el.querySelectorAll('button').forEach((b,i)=>b.onclick=async()=>{try{await call(`/api/admin/submissions/${+s.id}`,{method:'POST',headers:auth,body:JSON.stringify({action:i?'reject':'approve',item:i||s.type=='correction'?null:JSON.parse(el.querySelector('textarea').value)})});el.remove()}catch{alert('تعذّر الحفظ. راجع صيغة JSON.')}});$('#list').append(el)})}catch{$('#list').textContent='تعذّر الدخول أو الاتصال بالخادم.'}}
};
async function call(path,o={}){const r=await fetch(API+path,{...o,headers:{'Content-Type':'application/json',...o.headers}});if(!r.ok)throw r.status;return r.json()}
function play(id){const m=D.media.find(x=>x.id==id),box=$('#player');let html='لا يوجد رابط صوتي لهذه المادة بعد.';
 try{const u=new URL(m.media_url),h=u.hostname.replace('www.','');if(u.protocol=='https:'){
 if(h=='youtu.be'||h=='youtube.com'){const v=h=='youtu.be'?u.pathname.slice(1):u.searchParams.get('v');if(v)html=`<iframe allow="autoplay" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?autoplay=1"></iframe>`}
 else if(h=='soundcloud.com')html=`<iframe allow="autoplay" src="https://w.soundcloud.com/player/?auto_play=true&url=${encodeURIComponent(u.href)}"></iframe>`;
 else if(m.source_type=='audio_url')html=`<audio controls autoplay src="${esc(u.href)}"></audio>`}}catch{}
 box.hidden=false;box.innerHTML=`<button id="x" aria-label="إغلاق">✕</button> ${esc(m.title_ar)}<div>${html}</div>`;$('#x').onclick=()=>{box.hidden=true;box.innerHTML=''}}
function route(){const[v,id]=location.hash.slice(1).split('/');q.value='';(views[v]||views.home)(id);scrollTo(0,0)}
document.onclick=e=>{const b=e.target.closest('[data-play]'),s=e.target.closest('[data-size]');if(b)play(b.dataset.play);if(s){const r=document.documentElement,n=parseFloat(getComputedStyle(r).getPropertyValue('--fs'))+ +s.dataset.size;r.style.setProperty('--fs',Math.min(2.4,Math.max(1,n))+'rem')}};
q.oninput=()=>q.value.trim()?search(q.value):(views[location.hash.slice(1).split('/')[0]]||views.home)();
document.documentElement.classList.toggle('dark',localStorage.dark=='1');$('#mode').onclick=()=>localStorage.dark=document.documentElement.classList.toggle('dark')?'1':'0';
onhashchange=route;route();
call('/api/content').then(c=>{D.poems.push(...c.poems);D.media.push(...c.media);if(!/submit|admin/.test(location.hash))route()}).catch(()=>{});
