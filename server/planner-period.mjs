// A quota is paced within its existing week/month/quarter; frequency never changes.
const scope=`d, today(), s, prop("Start Date"), u, prop("Unit"),
 offset, ifs(u == "Week", floor(dateBetween(d, s, "days") / 7), u == "Month", dateBetween(d, s, "months"), floor(dateBetween(d, s, "months") / 3)),
 base, dateAdd(s, if(u == "Week", offset * 7, if(u == "Month", offset, offset * 3)), if(u == "Week", "days", "months")),
 stop, dateAdd(base, if(u == "Week", 7, if(u == "Month", 1, 3)), if(u == "Week", "days", "months"))`;
export const PERIOD_CHECKS_FORMULA=`lets(${scope},
 prop("Habits").map(current.prop("Days")).flat().unique().filter(not empty(current.prop("Date")) and current.prop("Date") >= base and current.prop("Date") < stop).length()
)`;
export const DUE_TODAY_FORMULA=`lets(${scope},
 f, prop("Frequency"), e, prop("End Date"),
 quota, ceil(f * min(dateBetween(stop, base, "days"), dateBetween(d, base, "days") + 1) / max(1, dateBetween(stop, base, "days"))),
 doneToday, prop("Habits").map(current.prop("Days")).flat().unique().some(not empty(current.prop("Date")) and formatDate(current.prop("Date"), "YYYY-MM-DD") == formatDate(d, "YYYY-MM-DD")),
 not prop("Archied") and not empty(s) and not empty(e) and d >= s and d < e and f > 0 and not empty(prop("Habits")) and prop("Period Checks") < quota and not doneToday
)`;

export function quotaDue({frequency,periodDays,elapsedDays,checks=0,doneToday=false,active=true,linked=true}){
 if(!Number.isFinite(frequency)||frequency<=0||!Number.isSafeInteger(periodDays)||periodDays<1||elapsedDays<0||elapsedDays>=periodDays||!active||!linked||doneToday)return false;
 return checks<Math.ceil(frequency*(elapsedDays+1)/periodDays);
}
