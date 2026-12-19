(function(){
var l=document.getElementById('loader');function hide(){l&&l.classList.add('done')}
window.addEventListener('load',function(){setTimeout(hide,350)});setTimeout(hide,2500);
var b=document.querySelector('.burger'),n=document.getElementById('nav');
b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)});
var t=document.getElementById('top');
window.addEventListener('scroll',function(){t.classList.toggle('show',scrollY>500)});
t.addEventListener('click',function(e){e.preventDefault();scrollTo({top:0,behavior:'smooth'})});
var f=document.getElementById('enq');
if(f)f.addEventListener('submit',function(e){e.preventDefault();var d=Object.fromEntries(new FormData(f)),m=document.getElementById('msg'),btn=f.querySelector('button');
btn.disabled=true;m.textContent='Sending...';
fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().then(function(j){return{r:r,j:j}})}).then(function(x){
if(x.r.status>=500)throw new Error('server');if(x.j.ok){f.reset();m.textContent='Thank you! Your enquiry has been sent. We will reply soon.'}else{m.textContent=x.j.error||'Something went wrong.'}btn.disabled=false;
}).catch(function(){var body=['Name: '+d.name,'Business: '+d.biz,'Email: '+d.email,'Phone: '+d.phone,'Service: '+d.service,'Budget: '+d.budget,'','Project:',d.desc].join('\n');
m.textContent='Server unavailable. Opening your email app instead...';btn.disabled=false;
location.href='mailto:'+window.KRIAR.email+'?subject='+encodeURIComponent('Website enquiry: '+d.service)+'&body='+encodeURIComponent(body)});});
})();
