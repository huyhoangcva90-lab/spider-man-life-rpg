// Display metadata only. Type/Event Key remain resolver-routing inputs.
export const LOG_KIND_FORMULA=`lets(
 p, replaceAll(prop("V4 Payload"), " ", ""),
 k, prop("Source Event Key"),
 ifs(
  prop("V4 Mode") == "QA", "QA",
  substring(k, 0, 15) == "quest-progress:", "Quest Progress",
  substring(k, 0, 6) == "quest:", "Quest Completed",
  contains(p, "\\\"action\\\":\\\"initialize\\\""), "Battle Setup",
  contains(p, "\\\"action\\\":\\\"start\\\""), "Battle Started",
  contains(p, "\\\"action\\\":\\\"close\\\""), "Battle Closed",
  contains(p, "\\\"action\\\":\\\"next-wave\\\""), "Wave Started",
  contains(p, "\\\"action\\\":\\\"wait\\\""), "Combat Wait",
  contains(p, "\\\"action\\\":\\\"convert\\\""), "Energy Exchange",
  contains(p, "\\\"action\\\":\\\"use\\\""), "Combat",
  not empty(prop("Type")), format(prop("Type")),
  "Legacy"
 )
)`;
export const RESULT_FORMULA='if(empty(prop("Resolution Status")), "Legacy · unverified", format(prop("Resolution Status")) + " · " + prop("Log Kind"))';
export const EFFECT_PREVIEW_FORMULA='if(empty(prop("Combat Result")), "", if(contains(prop("Combat Result"), "\\\"effectEvents\\\":"), "Immutable effect events · open Combat Result", "No effect-event snapshot recorded"))';
const signed=field=>`if(prop("${field}") != 0, " · ${field.replace(' Δ','')} " + if(prop("${field}") > 0, "+", "") + format(prop("${field}")), "")`;
export const NOTI_FORMULA=`prop("Result") + if(prop("Resolution Status") == "Applied", ${['HP Δ','Enemy HP Δ','Battle Point Δ','Energy Δ','Focus Δ','EXP Δ','Gold Δ','Gem Δ','Hero Token Δ','Spider Token Δ','Tech Parts Δ','AP Δ','Daily Energy Δ','Barrier Δ','Break Δ','Aura Δ','Attribute Δ','Item Quantity Δ'].map(signed).join(' + ')}, if(prop("Resolution Status") == "Error", " · " + prop("V4 Error"), ""))`;

export function gameLogKind({mode,key='',payload={},type}={}){
 if(mode==='QA')return 'QA';
 if(key.startsWith('quest-progress:'))return 'Quest Progress';
 if(key.startsWith('quest:'))return 'Quest Completed';
 return ({initialize:'Battle Setup',start:'Battle Started',close:'Battle Closed','next-wave':'Wave Started',wait:'Combat Wait',convert:'Energy Exchange',use:'Combat'})[payload.action]||type||'Legacy';
}
