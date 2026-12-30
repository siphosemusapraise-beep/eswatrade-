
const CATS=['Vehicles','Property','Phones & Electronics','Fashion','Home & Garden','Furniture','Building Materials','Farm Produce & Food','Books & Education','Services','Jobs','Other'];
const TOWNS=['Mbabane','Manzini','Big Bend','Nhlangano','Siteki','Piggs Peak','Hlatikulu','Mhlume','Lobamba','Mankayane','Other'];
const app=document.getElementById('app');
if(!CONFIG.url.startsWith('http')){app.innerHTML='<div class="box">Almost ready. Add your Supabase URL and key in <b>config.js</b>.</div>';throw 0}
const db=supabase.createClient(CONFIG.url,CONFIG.key);
let user=null,me=null;const seenPosts=new Set();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const money=p=>p==null||p==0?'Free':'E '+Number(p).toLocaleString('en');
const opts=(a,v,all)=>(all?`<option value="">${all}</option>`:'')+a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
const card=l=>`<a class="card" href="#item/${l.id}">${l.photos[0]?`<img loading="lazy" src="${esc(l.photos[0])}" alt="">`:'<div class="ph"></div>'}<div>${label(l)}<br>${esc(l.title)}<br><small>${esc(l.town)}</small></div></a>`;
const label=l=>l.kind&&l.kind!=='Item'?`<span class="tag">${l.kind}</span>${l.event_date?' '+esc(l.event_date):''}${+l.price?' '+money(l.price):''}`:`<span class="price">${money(l.price)}</span>`;
const post=l=>`<article class="box">${av(l.profiles?.name)} <a href="#seller/${l.seller}"><b>${esc(l.profiles?.name)}</b></a> <small>${new Date(l.created).toLocaleDateString()}, ${esc(l.town)}</small>
<p>${label(l)}</p><h3>${esc(l.title)}</h3><p>${esc(l.description)}</p>${l.photos[0]?`<a href="#item/${l.id}"><img class="full" loading="lazy" src="${esc(l.photos[0])}" alt=""></a>`:''}
<div class="row"><button class="plain" data-a="like" data-id="${l.id}">♥ ${l.likes[0].count}</button><a class="btn plain" href="#item/${l.id}">💬 ${l.comments[0].count}</a><button class="plain" data-a="share" data-id="${l.id}">Share</button></div></article>`;
async function like(id){if(!user){location.hash='me';return}
 let r=await db.from('likes').insert({listing:id,user_id:user.id});
 if(r.error?.code==='23505')r=await db.from('likes').delete().eq('listing',id).eq('user_id',user.id);return r}
async function share(id){const url=location.origin+'/#item/'+id;
 if(navigator.share)await navigator.share({url}).catch(()=>{});else prompt('Copy this link',url)}
const grid=a=>a?.length?`<div class="grid">${a.map(card).join('')}</div>`:'<p>Nothing here yet.</p>';
const live=()=>db.from('listings').select('*').eq('status','active').gt('expires',new Date().toISOString());
const data=r=>{if(r.error)throw r.error;return r.data};
const form=()=>Object.fromEntries(new FormData(app.querySelector('form')));
const onSubmit=fn=>app.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;
 try{await fn(form(),e.target)}catch(x){alert(x.message)}b.disabled=false};

async function shrink(file){
 const img=await createImageBitmap(file),s=Math.min(1,900/Math.max(img.width,img.height)),c=document.createElement('canvas');
 c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 return new Promise(r=>c.toBlob(r,'image/jpeg',.7));
}

const av=n=>`<span class="av">${esc((n||'?')[0].toUpperCase())}</span>`;
const cart={get(){try{return JSON.parse(localStorage.getItem('cart'))||[]}catch(e){return []}},
 set(a){try{localStorage.setItem('cart',JSON.stringify(a))}catch(e){}this.badge()},
 add(id){this.set([...new Set([...this.get(),+id])])},badge(){document.getElementById('count').textContent=this.get().length||''}};
const full=()=>live().select('*,profiles!seller(name),likes(count),comments(count)').order('created',{ascending:false});
const pages={};
function act(map){app.querySelectorAll('[data-a]').forEach(b=>b.onclick=async()=>{const y=scrollY,r=await map[b.dataset.a](b.dataset.id);if(r?.error)alert(r.error.message);if(b.dataset.a!=='share'){await route();scrollTo(0,y)}})}
