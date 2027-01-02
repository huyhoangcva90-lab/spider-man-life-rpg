// Keyboard exit for the opt-in art review; no battle/client state is accessed.
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||location.hash!=='#vfx-lab')return;
  event.preventDefault();event.stopPropagation();
  document.querySelector('#vfx-lab a[href="#"]')?.click();
  const stage=document.getElementById('stage');
  if(stage){if(!stage.hasAttribute('tabindex'))stage.tabIndex=-1;stage.focus({preventScroll:true});}
});
