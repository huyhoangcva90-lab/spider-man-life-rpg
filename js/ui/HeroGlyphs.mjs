import {skillGroup} from '../game/SkillPresentation.mjs';

const tiles=['heart','power','focus','energy','suit','skills','map','bag',
 'web','shock','strike','shield','ultimate','agility','badge','utility'];
const panels={SUITS:'suit',SKILLS:'skills',MAPS:'map',BADGES:'badge'};
const skillIcons=[
 ['shock',/shock|electric|lightning|thunder|venom.bl(it|as)|overload/],
 ['shield',/shield|parry|block|counter|defen|barrier/],
 ['web',/web|tether|netting|ensnare/],
 ['agility',/dodge|dash|glide|swing|jump|vault|reposition/],
 ['strike',/punch|combo|strike|slam|kick|takedown|uppercut/],
];

export function heroGlyph(name){
 const index=Math.max(0,tiles.indexOf(name));
 const step=100/3;
 return `<span class="hero-glyph" data-hero-icon="${tiles[index]}" aria-hidden="true" style="--hero-glyph-x:${index%4*step}%;--hero-glyph-y:${Math.floor(index/4)*step}%"></span>`;
}

export const heroPanelGlyph=tab=>heroGlyph(panels[tab]||'bag');

export function heroSkillGlyph(record){
 if(!record)return heroGlyph('skills');
 const group=skillGroup(record);
 if(group==='ultimate')return heroGlyph('ultimate');
 const identity=`${record['Animation Key']||''} ${record.Skill||''}`.toLowerCase();
 const match=skillIcons.find(([,pattern])=>pattern.test(identity));
 return heroGlyph(match?.[0]||(group==='passive'?'utility':group==='active'?'strike':'skills'));
}
