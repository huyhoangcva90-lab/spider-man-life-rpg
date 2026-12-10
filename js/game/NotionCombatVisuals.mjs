// Visual metadata only. HP, energy, cooldowns and rewards remain Notion state.
export const NATIVE_VISUALS=Object.freeze({
 'native-attack1':{effect:'impact'},'native-attack2':{effect:'impact'},'native-attack3':{effect:'kick'},'native-attack4':{effect:'launch'},
 'native-combo':{effect:'barrage'},'native-slide':{effect:'dash'},'native-pull':{effect:'pull'},'native-web-chain':{effect:'web'},
 'native-web1':{effect:'web'},'native-swing':{effect:'kick'},'native-airkick':{effect:'kick'},'native-airweb-chain':{effect:'web'},
 'native-dodge-perfect':{effect:'dodge'},'native-webswing':{effect:'swing'},'native-special':{effect:'web'},'native-team':{effect:'launch'}
});
export const LEGACY_NATIVE_NAMES=Object.freeze({'basic combo':'native-combo','spider-slide':'native-slide','web pull':'native-pull','webbings':'native-web-chain','web swing':'native-webswing','web shooters · battle lab ultimate':'native-special','punch':'native-attack1','heavy punch':'native-attack4','kick':'native-attack3','maximum spider':'native-combo','web strike':'native-slide','web trap':'native-web-chain','web shot':'native-web1','swing kick':'native-swing','aerial launch':'native-team','air punch':'native-team','air kick':'native-airkick','perfect dodge':'native-dodge-perfect'});
export function notionCombatVisual(skill){
 if(!skill||String(skill['Skill Type']).toLowerCase()==='passive')return null;
 const explicit=String(skill['Animation Key']||'').trim();
 const key=explicit||LEGACY_NATIVE_NAMES[String(skill.Skill||'').trim().toLowerCase()];
 const definition=NATIVE_VISUALS[key];if(!definition)return null;
 const allowed=new Set(Object.values(NATIVE_VISUALS).map(v=>v.effect));
 const requested=String(skill['Animation Effect']||'');
 return {key,effect:allowed.has(requested)?requested:definition.effect};
}
