// Display metadata only. Type/Event Key remain resolver-routing inputs.
export const LOG_KIND_FORMULA=`lets(
 p, replaceAll(prop("Payload"), "[^a-zA-Z0-9_:-]", " "),
 action, p.match("(^| )action *: *[a-z-]+").first().replaceAll("(^| )action *: *", ""),
 k, prop("Source Event Key"),
 ifs(
  prop("Mode") == "QA", "QA",
  substring(k, 0, 13) == "habit-streak:", "Streak Completed",
  substring(k, 0, 15) == "quest-progress:", "Quest Progress",
  substring(k, 0, 6) == "quest:", "Quest Completed",
  substring(k, 0, 8) == "mission:", "Mission Reward",
  substring(k, 0, 8) == "shop-v4:", "Gadget Purchase",
  action == "initialize", "Battle Setup",
  action == "start", "Battle Started",
  action == "close", "Battle Closed",
  action == "close-expired", "Battle Closed",
  action == "unlock-form", "Spider Form Unlocked",
  action == "select-form", "Spider Form Selection",
  action == "equip-gadget", "Gadget Loadout",
  action == "use-gadget", "Gadget Used",
  action == "next-wave", "Wave Started",
  action == "wait", "Combat Wait",
  action == "convert", "Energy Exchange",
  action == "daily-reset", "Daily Reset",
  action == "sync-ap", "AP Granted",
  action == "learn-node", "Skill Tree Learned",
  action == "use", "Combat",
  not empty(prop("Type")), format(prop("Type")),
  "Legacy"
 )
)`;
export const RESULT_FORMULA='if(empty(prop("Resolution Status")), "Legacy · unverified", format(prop("Resolution Status")) + " · " + prop("Log Kind"))';
export const EFFECT_PREVIEW_FORMULA='if(empty(prop("Combat Result")), "", if(contains(prop("Combat Result"), "\\\"effectEvents\\\":"), "Immutable effect events · open Combat Result", "No effect-event snapshot recorded"))';
const signed=field=>`if(prop("${field}") != 0, " · ${field.replace(' Δ','')} " + if(prop("${field}") > 0, "+", "") + format(prop("${field}")), "")`;
export const NOTI_FORMULA=`prop("Result") + if(prop("Resolution Status") == "Applied", ${['HP Δ','Enemy HP Δ','Battle Point Δ','Energy Δ','Focus Δ','EXP Δ','Gold Δ','Gem Δ','Hero Token Δ','Spider Token Δ','Tech Parts Δ','AP Δ','Daily Energy Δ','Barrier Δ','Break Δ','Aura Δ','Attribute Δ','Item Quantity Δ'].map(signed).join(' + ')}, if(prop("Resolution Status") == "Error", " · " + prop("Error"), ""))`;

export function gameLogKind({mode,key='',payload={},type}={}){
 if(mode==='QA')return 'QA';
 if(key.startsWith('habit-streak:'))return 'Streak Completed';
 if(key.startsWith('quest-progress:'))return 'Quest Progress';
 if(key.startsWith('quest:'))return 'Quest Completed';
 if(key.startsWith('mission:'))return 'Mission Reward';
 if(key.startsWith('shop-v4:'))return 'Gadget Purchase';
 return ({initialize:'Battle Setup',start:'Battle Started',close:'Battle Closed','close-expired':'Battle Closed','unlock-form':'Spider Form Unlocked','select-form':'Spider Form Selection','equip-gadget':'Gadget Loadout','use-gadget':'Gadget Used','next-wave':'Wave Started',wait:'Combat Wait',convert:'Energy Exchange','daily-reset':'Daily Reset','sync-ap':'AP Granted','learn-node':'Skill Tree Learned',use:'Combat'})[payload.action]||type||'Legacy';
}
