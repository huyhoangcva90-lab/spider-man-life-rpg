// All properties remain available; technical snapshots are grouped separately.
export const GAME_LOG_LAYOUT = {
  "main": [
    {
      "type": "title",
      "pinnedProperties": [
        "Log Kind",
        "Resolution Status",
        "Recorded At",
        "V4 Mode"
      ]
    },
    {
      "type": "properties",
      "sections": [
        {
          "name": "Kết quả đã ghi",
          "properties": [
            {
              "property": "Noti",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Result",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Outcome",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Date",
              "visibility": "hide_if_empty"
            }
          ]
        },
        {
          "name": "Nguồn nhiệm vụ và tiến trình",
          "properties": [
            {
              "property": "Hero",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Quest",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Mission",
              "visibility": "hide_if_empty"
            },
            {
              "property": "V4 Habit",
              "visibility": "hide_if_empty"
            },
            {
              "property": "V4 Task",
              "visibility": "hide_if_empty"
            },
            {
              "property": "V4 Goal",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Collectible Reward",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Achievement",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Medal",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Rank",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Attribute",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Skill Node",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Reward Item",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Inventory Item",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Spider Form",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Hero Team",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Marvel Support Used",
              "visibility": "hide_if_empty"
            },
            {
              "property": "🤖 NPC E.V",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Arena Map V4",
              "visibility": "hide_if_empty"
            }
          ]
        },
        {
          "name": "Snapshot chiến đấu",
          "properties": [
            {
              "property": "Combat Skill",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Boss Skill",
              "visibility": "hide_if_empty"
            },
            {
              "property": "👹 Bosses & Minion",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Gadget",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Battle ID",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Turn",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Wave",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Direct Damage",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Boss Direct Damage",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Effect Tick Damage",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Hit Chance %",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Crit Chance %",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Team Damage Bonus %",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Effect",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Effect Snapshot · Preview",
              "visibility": "hide_if_empty"
            }
          ]
        },
        {
          "name": "Thay đổi tài nguyên có dấu",
          "properties": [
            {
              "property": "HP Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Enemy HP Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Battle Point Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Energy Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Daily Energy Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Focus Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Barrier Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Break Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Aura Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "EXP Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Gold Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Gem Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Hero Token Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Spider Token Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Tech Parts Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "AP Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Attribute Δ",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Item Quantity Δ",
              "visibility": "hide_if_empty"
            }
          ]
        },
        {
          "name": "Điều phối và chống ghi trùng",
          "properties": [
            {
              "property": "Type",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Event Key",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Source Event Key",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Action ID",
              "visibility": "hide_if_empty"
            },
            {
              "property": "V4 Request Check",
              "visibility": "hide_if_empty"
            },
            {
              "property": "V4 Error",
              "visibility": "hide_if_empty"
            }
          ]
        },
        {
          "name": "Dữ liệu kỹ thuật bất biến",
          "properties": [
            {
              "property": "V4 Payload",
              "visibility": "hide_if_empty"
            },
            {
              "property": "V4 Before",
              "visibility": "hide_if_empty"
            },
            {
              "property": "V4 After",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Combat Input",
              "visibility": "hide_if_empty"
            },
            {
              "property": "Combat Result",
              "visibility": "hide_if_empty"
            }
          ]
        }
      ]
    },
    {
      "type": "editor"
    },
    {
      "type": "discussions"
    }
  ],
  "format": {
    "propertyIcons": "show",
    "pageFullWidth": true
  }
};
