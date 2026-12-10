// Current HP is the current schema. A missing value must never reset to Max HP.
export function enemyHp(enemy){
  return Number.isFinite(enemy?.['Current HP'])?enemy['Current HP']:Number.isFinite(enemy?.['HP - (1)'])?enemy['HP - (1)']:null;
}
