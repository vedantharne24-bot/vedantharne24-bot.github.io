// Recruiter view: everything that matters on one page. Works even if WebGL does not.
export function initQuick(){
  const d=document.querySelector('#quick');if(!d)return{open:()=>false};
  const lock=v=>document.documentElement.style.overflow=v?'hidden':'';
  const show=()=>{if(!d.open){d.showModal();d.scrollTop=0;lock(true)}};
  document.querySelectorAll('[data-quick]').forEach(b=>b.addEventListener('click',show));
  d.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>d.close()));
  d.addEventListener('close',()=>{lock(false);if(location.hash==='#quick')history.replaceState(null,'',location.pathname+location.search)});
  d.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{const t=b.dataset.copy;try{await navigator.clipboard.writeText(t);b.textContent='Copied to clipboard'}catch{getSelection().selectAllChildren(b)}setTimeout(()=>b.textContent=t,1800)}));
  const chk=()=>{if(location.hash==='#quick')show()};addEventListener('hashchange',chk);chk();
  return{open:()=>d.open};
}
