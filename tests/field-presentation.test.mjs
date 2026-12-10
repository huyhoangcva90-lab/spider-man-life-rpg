import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldAppTheme, renderFieldApp } from '../js/ui/FieldApps.js';
test('Native information layouts keep their presentation inside the shared Spider shell',()=>{
 for(const id of ['finance','timetable','journal','english']){
  assert.equal(fieldAppTheme(id),'original');
  assert.match(renderFieldApp(id),id==='timetable'?/life-reset\/time\/index.html/:/spiderTheme=original/);
  assert.match(renderFieldApp(id),/spider-field-toolbar/);
 }
});
test('Game and utility apps request the embedded Spider theme without changing their app routes',()=>{
 for(const id of ['launcher','gym','routine','dopamine','someday']){
  const html=renderFieldApp(id);
  assert.match(html,/spiderEmbed=1&amp;spiderTheme=spider/);
  assert.match(html,/spider-field-toolbar/);
 }
 assert.equal(renderFieldApp('unknown'),'');
});
