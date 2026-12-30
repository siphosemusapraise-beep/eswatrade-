Object.assign(pages,{
async admin(tab='reports'){
 if(me?.role!=='admin'){app.innerHTML='<p class="warn">Admins only.</p>';return}
 const [r,u,l]=await Promise.all([db.from('reports').select('*,listings(title)').eq('status','open'),db.from('profiles').select('*').order('joined',{ascending:false}).limit(100),db.from('listings').select('id,title,status,views').order('created',{ascending:false}).limit(100)]).then(a=>a.map(data));
 const rows={reports:r.map(x=>`<div class="box"><a href="#item/${x.listing}"><b>${esc(x.listings?.title)}</b></a><p>${esc(x.reason)}</p><button class="red" data-a="remove" data-id="${x.listing}">Remove post</button><button class="plain" data-a="close" data-id="${x.id}">Close report</button></div>`),
 users:u.map(x=>`<div class="box">${av(x.name)} <b>${esc(x.name)}</b> ${x.verified?'✅':''} ${x.banned?'⛔ banned':''}<div class="row"><button class="plain" data-a="verify" data-id="${x.id}">${x.verified?'Unverify':'Verify'}</button>${x.role==='admin'?'':`<button class="red" data-a="ban" data-id="${x.id}">${x.banned?'Unban':'Ban'}</button>`}</div></div>`),
 posts:l.map(x=>`<div class="box"><a href="#item/${x.id}">${esc(x.title)}</a><br><small>${x.status}, ${x.views} views</small><button class="${x.status==='removed'?'plain':'red'}" data-a="${x.status==='removed'?'restore':'remove'}" data-id="${x.id}">${x.status==='removed'?'Restore':'Remove'}</button></div>`)};
 app.innerHTML=`<h2>Admin</h2><div class="stats"><div><b>${u.length}</b>Users</div><div><b>${l.length}</b>Posts</div><div><b>${r.length}</b>Open reports</div><div><b>${l.reduce((t,x)=>t+x.views,0)}</b>Views</div></div>
 <div class="chips">${Object.keys(rows).map(k=>`<a class="${k===tab?'on':''}" href="#admin/${k}">${k}</a>`).join('')}</div>${(rows[tab]||rows.reports).join('')||'<p>Nothing here.</p>'}`;
 const set=(id,k)=>{const x=u.find(y=>y.id===id);return db.rpc('admin_set_user',{uid:id,make_verified:k==='v'?!x.verified:x.verified,make_banned:k==='b'?!x.banned:x.banned})};
 const status=(id,s)=>confirm('Are you sure?')&&db.from('listings').update({status:s}).eq('id',id);
 act({remove:id=>status(id,'removed'),restore:id=>status(id,'sold'),close:id=>db.from('reports').update({status:'resolved'}).eq('id',id),verify:id=>set(id,'v'),ban:id=>confirm('Change ban for this user?')&&set(id,'b')});
}
});
