export function habitColor(habit,index,fallback){
 const palette={Blue:'#c4c6e9',Green:'#a9c794',Red:'#ed8e95',Orange:'#e9ac7e',Yellow:'#fdb44e',Purple:'#ac95ce',Pink:'#e8b8cd',Gray:'#b4bec9',Brown:'#b99d89'};
 return palette[habit.color]||fallback[index%fallback.length];
}
