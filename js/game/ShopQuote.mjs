export const SHOP_CURRENCIES=[
 ['Price','Gold','Gold Δ'],['Gem Cost','Gem','Gem Δ'],
 ['Hero Token Cost','Hero Token','Hero Token Δ'],['Spider Token Cost','Spider Token','Spider Token Δ'],
 ['Tech Parts Cost','Tech Parts','Tech Parts Δ']
];
const nonnegative=value=>Number.isSafeInteger(value)&&value>=0;
export function gadgetQuote(properties){
 const quantity=properties['Quantity per Purchase'];
 if(!nonnegative(properties.Price)||!Number.isSafeInteger(quantity)||quantity<=0)return null;
 const costs=Object.fromEntries(SHOP_CURRENCIES.map(([key,currency])=>[currency,properties[key]??0]));
 if(!Object.values(costs).every(nonnegative)||!Object.values(costs).some(Boolean))return null;
 return {quantity,costs};
}
export function validShopQuote(quote){
 return !!quote&&Number.isSafeInteger(quote.quantity)&&quote.quantity>0&&quote.costs&&
  Object.keys(quote.costs).length===SHOP_CURRENCIES.length&&
  SHOP_CURRENCIES.every(([,currency])=>nonnegative(quote.costs[currency]));
}
export function sameShopQuote(a,b){
 return !!a&&validShopQuote(b)&&a.quantity===b.quantity&&SHOP_CURRENCIES.every(([,currency])=>a.costs[currency]===b.costs[currency]);
}
