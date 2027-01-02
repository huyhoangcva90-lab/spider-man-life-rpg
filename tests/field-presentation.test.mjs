import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldAppTheme, renderFieldApp } from '../js/ui/FieldApps.js';
test('Native information layouts keep their presentation without outer Spider toolbar',()=>{
 for(const id of ['finance','timetable','journal','english']){
  assert.equal(fieldAppTheme(id),'original');
  const html=renderFieldApp(id);
  assert.match(html,id==='timetable'?/life-reset\/time\/index.html/:/spiderTheme=original/);
  assert.match(html,/data-field-frameless="true"/);
  assert.doesNotMatch(html,/spider-field-toolbar/);
 }
});
test('Game and utility apps request the embedded Spider theme in frameless full-app mode',()=>{
 for(const id of ['launcher','gym','routine','dopamine','someday']){
  const html=renderFieldApp(id);
  assert.match(html,/spiderEmbed=1&amp;spiderTheme=spider&amp;spiderFrameless=1/);
  assert.match(html,/data-field-frameless="true"/);
  assert.doesNotMatch(html,/spider-field-toolbar/);
 }
 assert.equal(renderFieldApp('unknown'),'');
});
