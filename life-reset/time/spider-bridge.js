// Spider owns the surrounding frame and login; Time keeps Gambit's native UI.
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==parent)return;
 if(event.data?.type==='spider:open-app-settings')document.getElementById('settBtn')?.click();
});
