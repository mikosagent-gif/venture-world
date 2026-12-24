# Venture World — Claude Design & Mikos Webhook Handoff

## What this is
A 1-page integration contract so Claude can own the 3D scene, Meshy models, animations, and UI design while Mikos (Jonathan's Chief of Staff bot) stays plugged in as the live backend brain for real bot work, decisions, and fund data.

## 1. Mikos Live Webhook (Keep This Intact)
- Server-side env vars:
  - `MIKOS_WEBHOOK_URL` = `https://api2.cursor.sh/automations/webhook/9eed742a-7907-5a19-adfb-b73a01b64ded`
  - `MIKOS_WEBHOOK_KEY` = Bearer secret (stored in app Secrets, never exposed to client JS)
  - `STATUS_API_TOKEN` = optional bearer token for live bot status pushes
- POST JSON body:
  `{ "action": "decision | quick_dispatch | idea_slay | idea_graduate | ping", "bot": "Mikos | Mary | Mettie | Data Sniper | Brandy | Noggie | Mike | Finnie | Rory | Pinky", "item_id": "...", "decision": "approve | reject | revise | shortlist | kill", "title": "...", "note": "..." }`
- Keep local persistence fallback so the app remains 100% playable offline when env vars aren't set.

## 2. Visual Direction & Meshy MCP
- Theme: Dark Modern Estate (dark slate courtyard, architectural estate HQ with warm amber windows, glass Trophy Garage, pines, stone lanterns — mature action-RPG feel, zero pixel art).
- Meshy MCP is connected in Claude Code (`meshy` -> `https://mcp.meshy.ai/mcp`).

## 3. Jonathan's Next-Pass Build Ideas (Build Only When He Asks)
1. Project Final Boss Zones (each project has its own map zone + finish line boss; tasks are smaller minions).
2. Squad Rally (entering a project zone brings its assigned bots marching in with Jonathan).
3. Simulated Battle Arena + Live Strategy Comms (talk with bots, pick tasks to attack, watch working bots fight).
4. Business Idea Gladiator Battle Royale Arena (unarmored idea heroes enter; validation decides if they kill the enemy and graduate into a project).
5. Direct-to-Bot Webhooks (~5-15s live replies at $0 extra infra cost).
