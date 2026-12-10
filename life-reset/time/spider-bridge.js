// Sectograph handles the settings/session messages; announce iframe readiness once.
const ready=()=>parent.postMessage({type:'spider:field-ready'},location.origin);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
