import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createPreviewServer } from '../tools/preview_server.mjs';

test('The preview server serves the actual Effekseer binary with a MIME type accepted by streaming compilation',async()=>{
  const server=createPreviewServer();server.listen(0,'127.0.0.1');await once(server,'listening');
  const base=`http://127.0.0.1:${server.address().port}`;
  try{
    const response=await fetch(base+'/vendor/effekseer/effekseer-webgl.wasm');
    assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'application/wasm');
    assert.ok(Number(response.headers.get('content-length'))>1000000);
    assert.ok(await WebAssembly.compileStreaming(response) instanceof WebAssembly.Module);
    const head=await fetch(base+'/vendor/effekseer/effekseer-webgl.wasm',{method:'HEAD'});
    assert.equal(head.headers.get('content-type'),'application/wasm');assert.equal((await head.arrayBuffer()).byteLength,0);
    const script=await fetch(base+'/js/game/vfx/SourceImpactVfx.mjs',{method:'HEAD'});
    assert.match(script.headers.get('content-type'),/^application\/javascript/);
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
