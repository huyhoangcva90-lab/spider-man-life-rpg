import {propertyValue} from '../../js/integrations/notion/NotionGameAuthority.mjs';

export const POINTS='Skill Points';
export const GRANTED_LEVEL='Last AP Granted Level';
const value=(hero,key)=>propertyValue(hero.properties?.[key]);
const nonNegative=n=>Number.isSafeInteger(n)&&n>=0;

export function levelFromExperience(exp){
 if(!nonNegative(exp))return null;
 return Math.min(130,1+Math.floor((Math.sqrt(1444+8*exp)-38)/4));
}

const totalPoints=level=>level-1+2*Math.floor(level/10)+3*Math.floor(level/25);

export function pointGrant(hero,nextExp=value(hero,'Exp')){
 if(![POINTS,GRANTED_LEVEL].every(key=>hero.properties?.[key]?.type==='number'))return null;
 const saved=value(hero,GRANTED_LEVEL),balance=value(hero,POINTS);
 const current=levelFromExperience(value(hero,'Exp')),level=levelFromExperience(nextExp);
 if(current===null||level===null||level<current||!nonNegative(balance??0))return null;
 // A blank checkpoint is safe at level one with an empty balance. Existing higher-level
 // profiles need a confirmed starting checkpoint before any historical points are credited.
 const previous=saved??(current===1&&(balance??0)===0?1:null);
 if(!Number.isSafeInteger(previous)||previous<1||previous>current||level<=previous)return null;
 const delta=totalPoints(level)-totalPoints(previous);
 if(!nonNegative((balance??0)+delta))return null;
 return {
  before:{[POINTS]:balance,[GRANTED_LEVEL]:saved},
  after:{[POINTS]:(balance??0)+delta,[GRANTED_LEVEL]:level},delta
 };
}
