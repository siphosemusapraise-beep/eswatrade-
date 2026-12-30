async function route(){
 const [p,...a]=(location.hash.slice(1)||'home').split('/');
 document.querySelectorAll('nav a').forEach(n=>n.classList.toggle('on',n.hash==='#'+p&&p!=='post'));
 document.body.dataset.page=p;cart.badge();
 try{await(pages[p]||pages.home)(...a)}catch(e){app.innerHTML=`<p class="warn">Could not load: ${esc(e.message)}</p>`}
}
onhashchange=route;
db.auth.onAuthStateChange((ev,s)=>setTimeout(async()=>{
 if(ev==='PASSWORD_RECOVERY'){const pw=prompt('New password (8 or more characters)');if(pw){const r=await db.auth.updateUser({password:pw});alert(r.error?.message||'Password changed')}}
 user=s?.user||null;me=user?(await db.from('profiles').select('*').eq('id',user.id).single()).data:null;route();
},0));
