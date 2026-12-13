import test from 'node:test';
import assert from 'node:assert/strict';
import {heroCharacterScreen,safeHeroArt} from '../js/ui/HeroCharacterScreen.mjs';
test('Hero renders authoritative HP/BP separately and does not invent missing values',()=>{
 const html=heroCharacterScreen({profile:{Hero:'Peter',HP:72,'Max HP':100,'Battle Point':24,Energy:3,'Max Energy':10,Focus:7,Level:12,Exp:90},confirmed:true,mode:'live'});
 assert.match(html,/aria-label="HP"[^>]*--fill:72%/);assert.match(html,/Battle Point<\/span><strong>24/);
 assert.match(html,/Focus<\/span><strong>7/);assert.doesNotMatch(html,/lực chiến|CRIT|ATK|100 Focus/);
 const pending=heroCharacterScreen({profile:{HP:0,'Max HP':100}});
 assert.doesNotMatch(pending,/aria-label="HP"/);assert.match(pending,/HP<\/span><strong>—/);
 assert.match(pending,/Battle Point<\/span><strong>—/);
});
test('Confirmed equipment and every selected slot drive the profile instead of collection defaults',()=>{
 const profile={'Equipped Suit':['new'],'Skill Slot 1':['one','two'],'Skill Slot 2':[]};
 const html=heroCharacterScreen({profile,view:{suit:{id:'old',Suit:'Old'},skills:[{id:'one',Skill:'Web Trap','BP Cost':4},{id:'two',Skill:'Spider Shock','BP Cost':6}]},catalog:{suits:[{id:'new',Suit:'Current',Image:'/assets/current.png'}],skills:[{id:'unused',Skill:'Not selected'}]}});
 assert.match(html,/src="\/assets\/current.png"/);assert.doesNotMatch(html,/>Old<|Not selected/);
 assert.equal((html.match(/data-build-skill=/g)||[]).length,2);assert.match(html,/data-build-slot="Skill Slot 1"/);
 assert.match(html,/Chọn chiêu cho Skill Slot 2/);assert.match(html,/Chưa trang bị/);
});
test('Character art rejects unsafe sources and escapes Notion labels',()=>{
 for(const value of ['javascript:alert(1)','data:image/svg+xml,x','https://user:secret@example.org/x','https://example.org/a\nb'])assert.equal(safeHeroArt(value),'');
 assert.equal(safeHeroArt('/assets/map.png'),'/assets/map.png');
 const html=heroCharacterScreen({profile:{Hero:'<img onerror=x>'}});assert.doesNotMatch(html,/<img onerror/);assert.match(html,/&lt;img onerror=x&gt;/);
});
