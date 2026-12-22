# Schema liên quan Game Log

Snapshot 2026-12-22T07:28:35.188Z. Chỉ xuất schema; không đưa bản ghi cá nhân hoặc credential vào tài liệu. Relation target là DB nguồn. Các dependency formula dưới đây là tên trường được tham chiếu trực tiếp, không phải chứng nhận đã test toàn bộ công thức.

## Combat Skills

DB: 48d57df2-6e75-40d4-bf7c-74ab40957ec2. Tổng 36 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Scaling Stat | select |  |
| BP Cost | number |  |
| Use Status | formula |  |
| Power | number |  |
| 🕷️ Hero Profile 1 | relation | Hero Profile |
| Suggested BP Cost V4 | formula | Source Type, Skill Type, Focus Cost, Energy Cost |
| Cooldown | number |  |
| 🕷️ Hero Profile 2 | relation | Hero Profile |
| Animation Key | rich_text |  |
| Damage Class | select |  |
| Inspired By | multi_select |  |
| Animation Source | rich_text |  |
| Skill ID | unique_id |  |
| V4 Cost Ready | checkbox |  |
| Target | select |  |
| 🕷️ Hero Profile 3 | relation | Hero Profile |
| Formula | formula | Damage Preview, Energy Cost, Cooldown, Combat Effects |
| Energy Cost | number |  |
| Boss | relation | Bosses & Minion |
| Animation Effect | rich_text |  |
| Trigger | select |  |
| Attack | button |  |
| Spider-V | relation | Spider-Verse |
| Source Type | select |  |
| Effect Parameters | rich_text |  |
| image | files |  |
| Focus Cost | number |  |
| Skill Tree Nodes | relation | Spider Skill Tree |
| Damage Preview | formula |  |
| 🕷️ Hero Profile | relation | Hero Profile |
| Marvel Character | relation | Marvel Characters |
| Skill Type | select |  |
| Combat Effects | relation | Combat Effects |
| Description | rich_text |  |
| V4 Scaling Rate | number |  |
| Skill | title |  |

## Spider Gadgets

DB: e70aff2a-0a0b-4492-bc46-31e2753045f3. Tổng 39 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Combat Skill | relation | Combat Skills |
| Category | select |  |
| Reference URL | url |  |
| V4 Uses Left | rollup | relation V4 Check Hero; sum |
| Counter Method | rich_text |  |
| Effect Parameters | rich_text |  |
| Suggested Gold V4 | formula | Gadget Use, Level Req |
| Off-turn | checkbox |  |
| Gadget Use | select |  |
| V4 Stock | rollup | relation V4 Inventory; sum |
| Gadget Use Check V4 | formula | V4 Rules Ready, V4 Check Hero, V4 Uses Left, V4 Stock |
| Notes | rich_text |  |
| Image | files |  |
| Gameplay Effect | rich_text |  |
| Passive Parameters | rich_text |  |
| V4 Check Hero | relation | Hero Profile |
| Description | rich_text |  |
| Unlock Rank | relation | Hero Tier |
| Gold Cost | number |  |
| 🕷️ Hero Profile 1 | relation | Hero Profile |
| Boss Counter | checkbox |  |
| Cooldown | number |  |
| Tech Parts Cost | number |  |
| Counter Targets | rich_text |  |
| Level Req | number |  |
| Kind | select |  |
| Source | select |  |
| Suggested Tech V4 | formula | Gadget Use, Level Req |
| Combat Target | select |  |
| 🕷️ Hero Profile | relation | Hero Profile |
| Charges | number |  |
| Required Skill Node | relation | Spider Skill Tree |
| V4 Inventory | relation | Hero Inventory |
| Combat Effects | relation | Combat Effects |
| Attack | button |  |
| V4 Rules Ready | checkbox |  |
| Owner | select |  |
| Status | select |  |
| Gadget | title |  |

## Quests

DB: 4f919900-85d3-423b-8ae3-b0a252d55fed. Tổng 43 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Progress Unit | select |  |
| Tasks | relation | Master Calendar |
| Claim Reward | button |  |
| Completed At | date |  |
| Mission Done | formula | Mission |
| City Activity | relation | 82d6b205-3625-4a23-b4b9-055c745a3463 |
| Task Done | formula | Tasks |
| Focus Done | formula | Focus Target, Objective Verified |
| Type | select |  |
| Habit Done | formula | Habits, Streak Target |
| Status | select |  |
| Accept | button |  |
| Reward Hero Token | number |  |
| Habits | relation | Habits |
| V4 Reward Check | formula | Status, Objective Verified, Type, Reward Gold |
| Reward State | formula | Game Logs, V4 Mode, Source Event Key, Resolution Status |
| Done | formula | Status |
| Collectible Reward | relation | 🎒 Kỷ Vật & Vật Phẩm Người Nhện (Spidey Collectibles) |
| Difficulty | select |  |
| Streak Target | number |  |
| Repeat Frequency | number |  |
| NPC | relation | NPC Directory |
| Hero | relation | Hero Profile |
| Reward Tech Parts | number |  |
| Focus Target | number |  |
| Play Mode | select |  |
| Planner Done | formula | Habit Planner |
| Deadline | date |  |
| Target Amount | number |  |
| Current Amount | number |  |
| Reward Gem | number |  |
| Reward Gold | number |  |
| Date | date |  |
| Repeat Unit | select |  |
| Reward Spider Token | number |  |
| Focus Scene | select |  |
| Habit Planner | relation | 272d7876-36c6-8122-8446-e717b8137af1 |
| Game Logs | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| Reward XP | number |  |
| Quest Brief | rich_text |  |
| Objective Verified | checkbox |  |
| Mission | relation | Missions |
| Quest | title |  |

## Hero Profile

DB: 31277804-3056-440d-9f89-24eae4de7a67. Tổng 102 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| 1 | formula | HP, Max HP, Energy, Max Energy |
| 2 | formula | Attributes, Code, Point |
| 3 | formula | Exp, Gold, Gem, Hero Token |
| Effective Speed | formula |  |
| BP Rate V4 | formula | Level Preview V4, DISC Point V4 |
| Gadget State | rich_text |  |
| Active Spider Form | relation | Spider-Verse |
| Skill Slot 3 | relation | Combat Skills |
| Skill Slot 4 | relation | Combat Skills |
| V4 Conversion Energy | number |  |
| Wave Enemies | formula | Current Wave, 🚨 Missions, Wave 1, Wave 2, Wave 3, Wave 4, Wave 5, Wave 6, Bosses & Minions |
| Daily Energy | number |  |
| Active Hero Team | relation | Hero Teams |
| Combat Turn | number |  |
| Cooldown State | rich_text |  |
| Base Dodge % | formula | Attributes, Combat Stat Key |
| Owned Spider Forms | relation | Spider-Verse |
| Base Physical DEF | formula | Attributes, Combat Stat Key |
| Effect Resist Overrides | rich_text |  |
| Gadgets Slot 2 | relation | Spider Gadgets |
| Gadget Usage Date | date |  |
| Active Effect Catalog | relation | Combat Effects |
| Attributes | relation | Hero Attributes |
| Max HP | formula | Level, Attributes, Code, Point |
| CHA Point V4 | rollup | relation CHA Source; sum |
| Team Equip Check V4 | formula | Active Hero Team, Battle Status |
| Focus | number |  |
| Level Preview V4 | formula | Exp |
| DISC Source | relation | Hero Attributes |
| Learned Nodes | relation | Spider Skill Tree |
| Aura Multiplier V4 | formula | CHA Point V4 |
| Gadget Uses Left V4 | formula | Gadget Usage Date, Gadget Uses Today |
| Quests | relation | Quests |
| DISC Point V4 | rollup | relation DISC Source; sum |
| Gem | number |  |
| Energy Reset Date | date |  |
| Owned Marvel Heroes | relation | Marvel Characters |
| V4 Battle State | rich_text |  |
| AP Total Preview V4 | formula | Level Preview V4 |
| Base Magic ATK | formula |  |
| Equipped Medals V4 | relation | Badges & Medals |
| Last Resolved Action | rich_text |  |
| Exp | number |  |
| Game Logs | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| Medal Cap Check V4 | formula | 🎖️ Badges & Medals |
| Files & media | files |  |
| Spider Support | relation | Spider-Verse |
| V4 Engine Enabled | checkbox |  |
| Mode | select |  |
| BP Convert Check V4 | formula | V4 Conversion Energy, Energy Reset Date, Battle Status, Daily Energy |
| Skill Points | number |  |
| NPC | relation | NPC Directory |
| 🚨 Missions | relation | Missions |
| 🎖️ Badges & Medals | relation | Badges & Medals |
| EXP To Next Level V4 | formula | Level Preview V4, Exp |
| HP | number |  |
| Gadget Uses Today | number |  |
| Combat Ready | formula | HP, Combat Target, Battle ID |
| Aura | number |  |
| Base Crit Damage % | formula | Attributes, Combat Stat Key |
| Next Wave | formula | Current Wave, 🚨 Missions, Wave Numbers |
| Max Energy | formula |  |
| Medal Equip Check V4 | formula | Equipped Medals V4 |
| Gadgets Slot 1 | relation | Spider Gadgets |
| Gold | number |  |
| Tech Parts | number |  |
| Base Accuracy % | formula | Attributes, Combat Stat Key |
| Level | formula | Exp, Mode |
| 👹 Bosses & Minion | relation | Bosses & Minion |
| Spider Token | number |  |
| Wave Clear | formula | Battle ID, Combat Target, Battle Status, HP, Current HP |
| Battle ID | formula | V4 Battle Instance ID |
| Last AP Granted Level | number |  |
| Skill Slot 2 | relation | Combat Skills |
| Battle Status | select |  |
| Base Magic DEF | formula | Attributes, Combat Stat Key |
| V4 Writer Owner | rich_text |  |
| Marvel Support | relation | Marvel Characters |
| Energy | number |  |
| Hero Token | number |  |
| Effect State | rich_text |  |
| Skill Slot 1 | relation | Combat Skills |
| Battle Point | number |  |
| AP Earned Preview V4 | formula | Level |
| Base Speed | formula |  |
| Daily Resource Check V4 | formula | Energy Reset Date, Daily Energy, Battle Point |
| CHA Source | relation | Hero Attributes |
| Base Crit Chance % | formula | Attributes, Code, Point |
| Rank | relation | Hero Tier |
| Current Wave | number |  |
| Base Physical ATK | formula |  |
| Combat Target | relation | Bosses & Minion |
| 2 (1) | formula | Exp, Mode |
| V4 Battle Instance ID | rich_text |  |
| 🗺️ Arena Maps | relation | 🗺️ Arena Maps |
| BP Convert Preview V4 | formula | BP Convert Check V4, V4 Conversion Energy, BP Rate V4 |
| AP Grant Preview V4 | formula | Level Preview V4, Last AP Granted Level, AP Total Preview V4 |
| Spider Suits | relation | 81960105-f430-4059-90f3-d3c88916d1a8 |
| Form Change Check V4 | formula | Battle Status, Active Spider Form |
| Barrier | number |  |
| Combat Pack V2 | formula |  |
| Hero | title |  |

## Marvel Characters

DB: 7512b816-292b-467f-9d22-f9c3f48b23d6. Tổng 21 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Image | files |  |
| Notes | rich_text |  |
| Skills | relation | Combat Skills |
| Snap Card | files |  |
| NPC Role | select |  |
| Pixel Sprite | files |  |
| V4 Hero Aura | rollup | relation V4 Check Hero; sum |
| Aura Req | number |  |
| Team | relation | Hero Teams |
| V4 Hero Token | rollup | relation V4 Check Hero; sum |
| 🕷️ Hero Profile | relation | Hero Profile |
| Quests | relation | Quests |
| Button | button |  |
| Unlock Check V4 | formula | V4 Rules Ready, V4 Check Hero, V4 Hero Aura, Aura Req, V4 Hero Token, Hero Token Cost |
| Hero Token Cost | number |  |
| V4 Check Hero | relation | Hero Profile |
| Tier | select |  |
| V4 Rules Ready | checkbox |  |
| NPC Enabled | checkbox |  |
| Quote | rich_text |  |
| Character | title |  |

## Goal

DB: 272d7876-36c6-8172-9e4d-f3566c0d933d. Tổng 26 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Sub-item | relation | Goal |
| Goal # | select |  |
| 🏆 Spider Achievements | relation | Spider Achievements |
| Parent Goal | relation | Goal |
| Type | select |  |
| Project | relation | 272d7876-36c6-8140-83b5-ffd9ad528718 |
| Achieved/Competive | checkbox |  |
| V4 Goal Claim Check | formula | Achieved/Competive, Game Gold, Game XP |
| Habits | relation | Habits |
| Wish List | relation | 272d7876-36c6-81a9-9954-e741a68fa22a |
| Wheel of Life | relation | 2f4d7876-36c6-801c-aa64-f6dd56913a32 |
| Start | date |  |
| Deadline | date |  |
| Game XP | number |  |
| Year challenge | relation | 272d7876-36c6-8179-be4d-e169e55988df |
| Debt | relation | 272d7876-36c6-81a4-838e-db87dab979cb |
| Area | relation | 272d7876-36c6-8129-bc08-c0cb6eeb32a8 |
| Display | formula |  |
| Note | rich_text |  |
| Days Habit | relation | 272d7876-36c6-81c8-b8ad-c9d6fdada0b7 |
| Habit Planner | relation | 272d7876-36c6-8122-8446-e717b8137af1 |
| % Done Goal | formula | Type, Sub-item, Achieved/Competive, Habits, % Done, Project, Status, Tasks, Done, Area, Archied, Wish List, Debt |
| Game Gold | number |  |
| Tasks | relation | Master Calendar |
| ádsa | formula | Sub-item, Achieved/Competive, Habits, Project, Tasks, Area, Wish List, Debt |
| Name | title |  |

## Badges & Medals

DB: a9cdb338-1631-4ddf-ac39-c23ba5a095df. Tổng 28 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Attribute Min | number |  |
| Reward Hero Tokens | number |  |
| Bonus % | number |  |
| Requirement | rich_text |  |
| V4 Hero Level | rollup | relation V4 Check Hero; sum |
| Level Req | number |  |
| Achievement | relation | Spider Achievements |
| V4 Rules Ready | checkbox |  |
| V4 Check Hero | relation | Hero Profile |
| Required Attribute | relation | Hero Attributes |
| Passive Bonus | rich_text |  |
| Equipped | checkbox |  |
| V4 Hero Aura | rollup | relation V4 Check Hero; sum |
| 🕷️ Hero Profile | relation | Hero Profile |
| Attribute Check V4 | formula | Attribute Min, Required Attribute, V4 Attribute Point |
| Aura Level Check V4 | formula | V4 Rules Ready, V4 Check Hero, V4 Hero Level, Level Req, V4 Hero Aura, Aura Req |
| Aura Req | number |  |
| Attribute Req | rich_text |  |
| Tier | select |  |
| Reward Gems | number |  |
| Equip Slot | select |  |
| Image | files |  |
| V4 Attribute Point | rollup | relation Required Attribute; sum |
| Earned On | date |  |
| Unlocked | checkbox |  |
| Reward Gold | number |  |
| Category | select |  |
| Medal | title |  |

## 🎒 Kỷ Vật & Vật Phẩm Người Nhện (Spidey Collectibles)

DB: 3d8d7876-36c6-81fa-9ffd-ca8ad00e62f9. Tổng 9 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Trạng Thái | select |  |
| Khu Vực | select |  |
| Phần Game | select |  |
| Ảnh Kỷ Vật | files |  |
| Phân Loại | select |  |
| Chủ Sở Hữu | select |  |
| Phần Thưởng | rich_text |  |
| Ghi Chú & Ký Ức | rich_text |  |
| Kỷ Vật / Vật Phẩm | title |  |

## Habits

DB: 272d7876-36c6-81a2-9bf8-e4d5e588e173. Tổng 40 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Goal | relation | Goal |
| Week View | formula | Days, Date, Sleep early |
| Period | select |  |
| Lifetime Checks | formula | Days |
| Core Attribute | relation | Hero Attributes |
| Check | formula |  |
| Primary Attribute | relation | Hero Attributes |
| Button | button |  |
| Energy +/- | number |  |
| Core Stat XP | formula | Core Attribute, Game Enabled, Lifetime Checks, Stat XP / Check |
| Today | checkbox |  |
| Duration | formula | Starts on, Ends on, What do I expect at the end? |
| Game Enabled | checkbox |  |
| Color | select |  |
| Days | relation | 272d7876-36c6-81c8-b8ad-c9d6fdada0b7 |
| Streak | formula | Starts on, Days, Date |
| Ends on | formula | Starts on |
| XP / Check | number |  |
| All 30 day | formula | Color, Days, Habits, Name, Date |
| Stat XP / Check | number |  |
| Training Type | select |  |
| Routine | relation | 272d7876-36c6-8111-8129-d3f09218cb2f |
| What do I expect at the end? | rich_text |  |
| Msg | formula | Ends on, Days, % Done, Starts on |
| Habit Notification | relation | 272d7876-36c6-81a4-89ca-c281e7c45ce2 |
| Dash View | formula | Period, Color, Days, Date |
| Priority | select |  |
| Habit Planner | relation | 272d7876-36c6-8122-8446-e717b8137af1 |
| Timeblock | select |  |
| % Done | formula | Days |
| Yesterday | checkbox |  |
| Week | formula | Starts on |
| Gold / Check | number |  |
| Type | select |  |
| This month | formula | Color, Days, Date |
| Secondary Attribute | relation | Hero Attributes |
| Name | title |  |
| Starts on | date |  |
| Description | rich_text |  |
| Status | status |  |

## Combat Effects

DB: b600cbde-587f-41e2-9d7d-3d3e49ad8e75. Tổng 26 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Threshold Effect 1 | relation | Combat Effects |
| Modifier Mode | select |  |
| Default Duration | number |  |
| Max Stacks | number |  |
| Trigger | select |  |
| Combat Flags | multi_select |  |
| Dispellable | checkbox |  |
| Expire Mode | select |  |
| Secondary Stat | select |  |
| Rule Type | select |  |
| Threshold 2 | number |  |
| Default Buildup | number |  |
| Primary Stat | select |  |
| Skills | relation | Combat Skills |
| Stack Mode | select |  |
| Resolution Rule | rich_text |  |
| Default Potency | number |  |
| Threshold 1 | number |  |
| Secondary Potency | number |  |
| Affected Stats | multi_select |  |
| ⚡ Game Log | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| Cleanseable | checkbox |  |
| Description | rich_text |  |
| Tick Mode | select |  |
| Threshold Effect 2 | relation | Combat Effects |
| Effect | title |  |

## Spider Achievements

DB: d2110e05-3eb5-4693-b86c-fa3097daa809. Tổng 16 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Gold | number |  |
| Progress | formula |  |
| Target | number |  |
| Gem | number |  |
| Difficulty | select |  |
| Requirement | rich_text |  |
| Game Logs | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| Category | select |  |
| Image | files |  |
| 🎯 Goal | relation | Goal |
| Status | status |  |
| Hero token | number |  |
| Base Aura Reward | number |  |
| Status Log | formula | Status, Progress |
| Reward | formula |  |
| Achievement | title |  |

## 🗺️ Arena Maps

DB: 2d74dc2a-f9b7-4b19-b55d-0d61172abc4b. Tổng 30 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Map Unlock Check V4 | formula | V4 Rules Ready, V4 Check Hero, V4 Hero Level, V4 Unlock Level, V4 Previous Cleared Count, V4 Previous Map |
| V4 Rules Ready | checkbox |  |
| Exploration Progress V4 | formula | V4 Exploration Target, V4 Exploration Done |
| V4 Previous Map | relation | 🗺️ Arena Maps |
| V4 Cleared | checkbox |  |
| Category | select |  |
| V4 Unlock Level | number |  |
| 🕷️ Hero Profile | relation | Hero Profile |
| V4 Hero Level | rollup | relation V4 Check Hero; sum |
| V4 Exploration Done | number |  |
| V4 Previous Cleared Count | rollup | relation V4 Previous Map; sum |
| Weather | rich_text |  |
| Reference | url |  |
| Files & media | files |  |
| V4 Check Hero | relation | Hero Profile |
| Available | checkbox |  |
| Place | place |  |
| Unlock Level | number |  |
| Description | rich_text |  |
| Battle Background | files |  |
| Source Game | multi_select |  |
| V4 Cleared Flag | formula | V4 Cleared |
| Map Key | rich_text |  |
| Battle Pixel Background | files |  |
| Map Clear Check V4 | formula | V4 Rules Ready, V4 Exploration Done, V4 Exploration Target, V4 Clear Mission |
| District | rich_text |  |
| V4 Exploration Target | number |  |
| V4 Clear Mission | relation | Missions |
| Story Order | number |  |
| Map | title |  |

## Hero Inventory

DB: 432d7876-36c6-81c7-92f3-dbb8bc59cf33. Tổng 12 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Marvel Item | relation | e3f21f44-5568-4d36-bed3-4816eb1ad285 |
| Shop Product | relation | Rewards & Item Shop |
| Last Event Key | rich_text |  |
| Notes | rich_text |  |
| Gadget | relation | Spider Gadgets |
| Quantity | number |  |
| Equip Slot | select |  |
| Equipped | checkbox |  |
| State | select |  |
| Hero | relation | Hero Profile |
| Quantity Check V4 | formula | Hero, Quantity, State |
| Inventory Item | title |  |

## Bosses & Minion

DB: 12b9c24c-0fa6-4eff-8d1b-199c7ee1b3c9. Tổng 58 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Damage Class | select |  |
| Max HP | number |  |
| ⚡ Game Log | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| Recommended Level | formula |  |
| Base Dodge % | number |  |
| Immune Effects | relation | Combat Effects |
| Last Resolved Action | rich_text |  |
| Weak Effects | relation | Combat Effects |
| Resist Effects | relation | Combat Effects |
| Phase 2 Skills | relation | Combat Skills |
| Barrier | number |  |
| Break Current | number |  |
| Phase 3 Skills | relation | Combat Skills |
| Phase Rules | rich_text |  |
| Base Crit Damage % | number |  |
| Faction | select |  |
| Spider Battle Idle | files |  |
| Idle Pose | files |  |
| Cooldown State | rich_text |  |
| Current Phase | formula | Current HP, Max HP, Phase Count, Phase 4 HP %, Phase 3 HP %, Phase 2 HP % |
| Next Boss Skill | formula | Current Phase, Phase 4 Skills, Phase 3 Skills, Phase 2 Skills, Phase 1 Skills, Combat Turn |
| Web Resist | number |  |
| Phase 4 HP % | number |  |
| Combat Turn | number |  |
| Phase 2 HP % | number |  |
| Phase 1 Skills | relation | Combat Skills |
| Quote | rich_text |  |
| Phase 4 Skills | relation | Combat Skills |
| Spider Battle Sprite | files |  |
| DEF | number |  |
| Reward Gems | number |  |
| ATK | number |  |
| Image | files |  |
| Phase 3 HP % | number |  |
| Base Crit Chance % | number |  |
| Base Speed | number |  |
| Skills | relation | Combat Skills |
| Effect State | rich_text |  |
| Reward XP | number |  |
| Formula | formula |  |
| Phase Count | number |  |
| Reward Gold | number |  |
| Enemy Role | select |  |
| Type | select |  |
| Notes | rich_text |  |
| Marvel Snap | files |  |
| Base Accuracy % | number |  |
| Tier Rank | select |  |
| Tier | relation | Hero Tier |
| Active Effect Catalog | relation | Combat Effects |
| Break Max | number |  |
| Battle ID | rich_text |  |
| Effect Resist Overrides | rich_text |  |
| 🕷️ Hero Profile 1 | relation | Hero Profile |
| Current HP | number |  |
| Enemy Class | select |  |
| Magic DEF | number |  |
| Boss | title |  |

## Hero Tier

DB: 23041392-ef46-4827-b2f5-878f5bd310e1. Tổng 16 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Description | rich_text |  |
| Bosses Required | number |  |
| Trial Boss | rich_text |  |
| Unlocks | rich_text |  |
| image | files |  |
| Gem Reward Preview V4 | formula | Min Level |
| Game Logs | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| Order | number |  |
| Nút | button |  |
| V4 Rank Rules Ready | checkbox |  |
| Min Level | number |  |
| Challenges Required | number |  |
| Next Rank | relation | Hero Tier |
| Rank Trial | checkbox |  |
| Heroes | relation | Hero Profile |
| Rank | title |  |

## Rewards & Item Shop

DB: af8d7876-36c6-8356-bc35-8109eacafedc. Tổng 42 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Hero Token Cost | number |  |
| Store Type | select |  |
| Legacy Price | number |  |
| V4 Draft Note | rich_text |  |
| Purchase Number | formula | Purchase times |
| Tech Parts Cost | number |  |
| Undo Buying  | button |  |
| Spider Token Cost | number |  |
| V4 Tech Parts | rollup | relation V4 Check Hero; sum |
| Effect | rich_text |  |
| Quantity per Purchase | number |  |
| Actual Energy Δ | formula | Energy Δ, Hero Max Energy, Hero Energy |
| Legacy Source | relation | b8bd7876-36c6-82c3-869a-81adff1240e3 |
| V4 Gold | rollup | relation V4 Check Hero; sum |
| Reward Class | select |  |
| Gem Cost | number |  |
| Shop Category | select |  |
| Price | number |  |
| Can Buy | formula | Hero Linked, Game Enabled, Hero Gold, Price, Hero Gems, Gem Cost |
| V4 Spider Token | rollup | relation V4 Check Hero; sum |
| Gold Gem Check V4 | formula | V4 Rules Ready, V4 Check Hero, V4 Gold, Price, V4 Gem, Gem Cost |
| Final Cost | formula | Purchase times, Price |
| Hero HP After | formula | Hero HP, Actual HP Δ |
| Material Check V4 | formula | V4 Tech Parts, Tech Parts Cost, V4 Spider Token, Spider Token Cost, V4 Hero Token, Hero Token Cost |
| Hero Linked | formula |  |
| V4 Check Hero | relation | Hero Profile |
| V4 Hero Token | rollup | relation V4 Check Hero; sum |
| HP Δ | number |  |
| Marvel Item | relation | e3f21f44-5568-4d36-bed3-4816eb1ad285 |
| Energy Δ | number |  |
| Buy Checkbox | checkbox |  |
| Actual HP Δ | formula | HP Δ, Hero Max HP, Hero HP |
| Image | files |  |
| Hero Energy After | formula | Hero Energy, Actual Energy Δ |
| Aesthetic Price | formula | Price |
| Gadget | relation | Spider Gadgets |
| V4 Gem | rollup | relation V4 Check Hero; sum |
| Buy | button |  |
| Purchase times | number |  |
| Game Enabled | checkbox |  |
| V4 Rules Ready | checkbox |  |
| Name | title |  |

## Hero Teams

DB: bd106432-04e2-4378-934f-b9a881efbe70. Tổng 16 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Description | rich_text |  |
| Base | rich_text |  |
| 🦸 Marvel Characters  | relation | Marvel Characters |
| Damage Bonus Preview V4 | formula | 🦸 Marvel Characters  |
| Collected Count V4 | formula | V4 Collected Members |
| V4 Collection Verified | checkbox |  |
| Category | select |  |
| V4 Collected Members | relation | Marvel Characters |
| Team Unlock Check V4 | formula | V4 Rules Ready, V4 Check Hero, Roster Size V4, Collected Count V4 |
| Team Bonus V4 | formula | V4 Rules Ready, V4 Collection Verified, Roster Size V4, Collected Count V4, Damage Bonus Preview V4 |
| V4 Check Hero | relation | Hero Profile |
| Collection Progress V4 | formula | 🦸 Marvel Characters , V4 Collected Members |
| Image | files |  |
| Roster Size V4 | formula | 🦸 Marvel Characters  |
| V4 Rules Ready | checkbox |  |
| Team | title |  |

## Master Calendar

DB: 272d7876-36c6-81d9-ae35-d494508b25d0. Tổng 70 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Area | relation | 272d7876-36c6-8129-bc08-c0cb6eeb32a8 |
| Files & media | files |  |
| Note | rich_text |  |
| Companies | relation | 272d7876-36c6-8163-81fb-d8ae71516c9d |
| Progress | rollup | relation Sub-Tasks; percent_checked |
| Next | relation | Master Calendar |
| V4 Time Check | formula | Game Enabled, Done, V4 Verified Minutes, V4 Deep Work Minutes |
| Done | checkbox |  |
| UnPause | button |  |
| Assignee | people |  |
| V4 Gold Preview | formula | V4 Time Check, V4 Verified Minutes |
| Start | date |  |
| Last edit time | last_edited_time |  |
| Game Enabled | checkbox |  |
| Do | button |  |
| Status time | select |  |
| V4 Deep Work Minutes | number |  |
| Today Track | relation | 272d7876-36c6-8151-bb16-e641f2a49c2c |
| My Bookshelf | relation | 272d7876-36c6-8142-8726-d4df5d072a25 |
| Calendar | select |  |
| Project | relation | 272d7876-36c6-8140-83b5-ffd9ad528718 |
| Game Focus | number |  |
| Overview | formula | Assignee, Date, Deadline, Area, Project |
| Detail | formula |  |
| Step Edit | select |  |
| Type Website | select |  |
| V4 Verified Minutes | number |  |
| Archived | checkbox |  |
| Target | select |  |
| Before | relation | Master Calendar |
| Game Energy Δ | number |  |
| Event ID | rich_text |  |
| Contacts | relation | 272d7876-36c6-81d3-bef5-e0a2129eef33 |
| Actionable | formula |  |
| Game Attribute | relation | Hero Attributes |
| Duration | formula | End, Start, Paused Time, Time Pause |
| Game Stat XP | number |  |
| Priority | multi_select |  |
| Game XP | number |  |
| Daily Energy Cost | number |  |
| Blocked By Status | rollup | relation Before; percent_per_group |
| Parent task | relation | Master Calendar |
| Calendar ID | formula | Type |
| Pause | button |  |
| Notelink | relation | 272d7876-36c6-81da-a347-fed003f02cf0 |
| V4 EN Preview | formula | V4 Time Check, V4 Verified Minutes |
| Important | checkbox |  |
| End | date |  |
| Platform | multi_select |  |
| Sub-Tasks | relation | Master Calendar |
| Actual | select |  |
| Date | date |  |
| Paused Time | relation | 272d7876-36c6-81cd-b617-d94cc1e5d501 |
| V4 Focus Preview | formula | V4 Time Check, V4 Deep Work Minutes |
| Urgent | checkbox |  |
| Game Gold | number |  |
| Goal | relation | Goal |
| Priority Matrix | formula | Important, Urgent |
| Complete | button |  |
| Time | formula | Status, Start, End, Paused Time, Time Pause, Date |
| V4 EXP Preview | formula | V4 Gold Preview |
| Courses | relation | 272d7876-36c6-813a-8d42-c63c3f321ccc |
| Name | title |  |
| Tags | multi_select |  |
| Status | status |  |
| Day of week | multi_select |  |
| Type English | select |  |
| Type | select |  |
| URL | url |  |
| Deadline | date |  |

## Spider-Verse

DB: 58e3e157-b3c1-4328-bb3b-8fa706138cd8. Tổng 17 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| V4 Hero Aura | rollup | relation V4 Check Hero; sum |
| 🕷️ Hero Profile | relation | Hero Profile |
| V4 Check Hero | relation | Hero Profile |
| Snap Card | files |  |
| Notes | rich_text |  |
| V4 Spider Token | rollup | relation V4 Check Hero; sum |
| Skills | relation | Combat Skills |
| Image | files |  |
| Tier | select |  |
| Aura Req | number |  |
| V4 Hero Level | rollup | relation V4 Check Hero; sum |
| Quote | rich_text |  |
| V4 Rules Ready | checkbox |  |
| Evolution Level Req | number |  |
| Unlock Check V4 | formula | V4 Rules Ready, V4 Check Hero, V4 Hero Level, Evolution Level Req, V4 Hero Aura, Aura Req, V4 Spider Token, Spider Token Cost |
| Spider Token Cost | number |  |
| Spider | title |  |

## Hero Attributes

DB: 322ce75c-14be-4dff-9de4-f4fdaa5385cf. Tổng 13 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Formula | formula |      , Points Vote Level, Points, Current Level |
| Habits | relation | Habits |
| Game Logs | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| image | files |  |
| Bad Habit | formula | Habits, Type |
| Code | select |  |
| Point | number |  |
| Date | date |  |
| Good Habit | formula | Habits, Type |
| NPC | relation | NPC Directory |
| Combat Stat Key | formula | Code, Point |
| Text | rich_text |  |
| Attribute | title |  |

## NPC Directory

DB: 3cdd7876-36c6-805c-8f70-fa9b142ae0e4. Tổng 9 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Formula | formula |  |
| Gem Target | number |  |
| Công thức | formula | 🧬 Hero Attributes, Good Habit |
| ⚡ Game Log | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| Exp Target | number |  |
| 🧬 Hero Attributes | relation | Hero Attributes |
| 🕷️ Hero Profile | relation | Hero Profile |
| Quests | relation | Quests |
| NPC | title |  |

## Spider Skill Tree

DB: f9994d7a-584d-45b3-8fa9-93f3e9551c85. Tổng 28 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Skill | relation | Combat Skills |
| Order | number |  |
| Level AP Check V4 | formula | V4 Rules Ready, V4 Check Hero, V4 Hero Level, Level Req, V4 Hero AP, SP Cost |
| Level Req | number |  |
| Tier | number |  |
| Suggested Attribute Min V4 | formula | Level Req |
| Required Attribute | relation | Hero Attributes |
| Description | rich_text |  |
| Passive Value | number |  |
| Node Type | select |  |
| Effects | relation | Combat Effects |
| V4 Attribute Point | rollup | relation Required Attribute; sum |
| Attribute Min | number |  |
| Requires | relation | Spider Skill Tree |
| Unlock Type | select |  |
| Attribute Check V4 | formula | Attribute Min, Required Attribute, V4 Attribute Point |
| Status | select |  |
| Unlocks | relation | Spider Skill Tree |
| Passive Trigger | select |  |
| V4 Rules Ready | checkbox |  |
| Branch | select |  |
| V4 Hero AP | rollup | relation V4 Check Hero; sum |
| V4 Check Hero | relation | Hero Profile |
| Passive Stat | select |  |
| SP Cost | number |  |
| Gadget | relation | Spider Gadgets |
| V4 Hero Level | rollup | relation V4 Check Hero; sum |
| Node | title |  |

## Missions

DB: 6af7b195-bf74-4e9f-9ee4-29c187a2667b. Tổng 27 property.

| Property | Kiểu | Nguồn / dependency trực tiếp |
|---|---|---|
| Suggested Gold V4 | formula | Kind |
| Wave Numbers | formula | Wave 1, Wave 2, Wave 3, Wave 4, Wave 5, Wave 6, Bosses & Minions |
| Game Logs | relation | d16b025b-8459-4aa9-8c9d-f1856e5e8d48 |
| Wave 3 | relation | Bosses & Minion |
| Wave 2 | relation | Bosses & Minion |
| Status | select |  |
| Kind | select |  |
| Select | button |  |
| Wave 6 | relation | Bosses & Minion |
| Universe | select |  |
| Arena Map | relation | 🗺️ Arena Maps |
| Notes | rich_text |  |
| Wave 5 | relation | Bosses & Minion |
| Bosses & Minions | relation | Bosses & Minion |
| Suggested EXP V4 | formula | Kind |
| Reward Gold | number |  |
| Wave 1 | relation | Bosses & Minion |
| Claim | button |  |
| Files & media | files |  |
| Chapter | select |  |
| V4 Reward Ready | checkbox |  |
| Reward XP | number |  |
| This wave | formula | 🕷️ Hero Profile, Wave Numbers, Status, Current Wave, Wave 1, Wave 2, Wave 3, Wave 4, Wave 5, Wave 6, Bosses & Minions |
| Reward State | formula | Game Logs, Event Key, Resolution Status, Status |
| 🕷️ Hero Profile | relation | Hero Profile |
| Wave 4 | relation | Bosses & Minion |
| Encounter | title |  |
