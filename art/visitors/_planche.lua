-- ===========================================================================
-- Wazo : planche de revue des visiteurs, rendue directement depuis les fiches
-- species/<id>.lua (sans construire). Outil de revue, rien pour le jeu.
--
--   & $ase lua art\visitors\_planche.lua --out art\preview mode=cards ids=egret,heron name=x k=6 cols=4
--
-- mode = cards  : idle1 agrandi, x2 et x1 sur ciel / neige / nuit / herbe, nom ;
--        frames : une ligne par espece, 6 frames, fonds alternes ;
--        shadow : comme cards, en silhouette (jeu « L'oeil du naturaliste »).
-- ===========================================================================
local px = dofile("/app/lib/pixel.lua")
local HERE = (debug.getinfo(1, "S").source:gsub("^@", ""):match("^(.*)/[^/]*$")) or "."

local FONT = { -- 3x5, une ligne = 3 bits
  a = {2,5,7,5,5}, b = {6,5,6,5,6}, c = {3,4,4,4,3}, d = {6,5,5,5,6}, e = {7,4,6,4,7}, f = {7,4,6,4,4},
  g = {3,4,5,5,3}, h = {5,5,7,5,5}, i = {7,2,2,2,7}, j = {1,1,1,5,2}, k = {5,5,6,5,5}, l = {4,4,4,4,7}, m = {5,7,7,5,5},
  n = {6,5,5,5,5}, o = {2,5,5,5,2}, p = {6,5,6,4,4}, q = {2,5,5,6,3}, r = {6,5,6,5,5}, s = {3,4,2,1,6}, t = {7,2,2,2,2},
  u = {5,5,5,5,7}, v = {5,5,5,5,2}, w = {5,5,7,7,5}, x = {5,5,2,5,5}, y = {5,5,2,2,2}, z = {7,1,2,4,7},
  ["-"] = {0,0,7,0,0}, ["'"] = {2,2,0,0,0},
}

px.run(function()
  local P = app.params
  local B = dofile(HERE .. "/base.lua")
  local k = tonumber(P.k or "6")
  local mode = P.mode or "cards"
  local ids = {}
  for id in string.gmatch(P.ids, "[^,]+") do ids[#ids + 1] = id end
  local bg = { px.hex("cfe9f2"), px.hex("f2f6fc"), px.hex("26304a"), px.hex("8fc46a") }
  local ink, paper = px.hex("2a2430"), px.hex("e9e4da")
  local cols = (mode == "frames") and 1 or tonumber(P.cols or "4")
  local cw = (mode == "frames") and (6 * 24 * k + 8) or (24 * k + 60)
  local ch = 24 * k + ((mode == "frames") and 4 or 22)
  local rows = math.ceil(#ids / cols)
  local out = Image(cols * cw + 4, rows * ch + 4, ColorMode.RGB)
  for y = 0, out.height - 1 do for x = 0, out.width - 1 do out:drawPixel(x, y, paper) end end
  local flat = mode == "shadow"
  local function put(pix, x0, y0, s, c)
    for y = 0, 24 * s - 1 do for x = 0, 24 * s - 1 do
      local h = pix[(y // s) * 24 + x // s]
      local v = c
      if h then v = flat and ink or px.hex(h:sub(2)) end
      out:drawPixel(x0 + x, y0 + y, v)
    end end
  end
  for i, id in ipairs(ids) do
    local S = dofile(HERE .. "/species/" .. id .. ".lua")(B)
    S.id = id
    local poses = S.poses or B.POSES
    local x0, y0 = 4 + ((i - 1) % cols) * cw, 4 + ((i - 1) // cols) * ch
    if mode == "frames" then
      for f = 1, 6 do put(B.render(S, poses[f]), x0 + (f - 1) * 24 * k, y0, k, bg[(f - 1) % 4 + 1]) end
    else
      local pix = B.render(S, poses[1])
      local xs = x0 + 24 * k
      put(pix, x0, y0, k, bg[1])
      put(pix, xs, y0, 2, bg[2])
      put(pix, xs, y0 + 48, 2, bg[3])
      put(pix, xs, y0 + 96, 1, bg[2])
      put(pix, xs + 24, y0 + 96, 1, bg[4])
      local tx = x0
      for c in (S.name or id):lower():gmatch(".") do
        local g = FONT[c]
        if g then
          for r = 0, 9 do for q = 0, 5 do
            if (g[r // 2 + 1] >> (2 - q // 2)) & 1 == 1 then out:drawPixel(tx + q, y0 + 24 * k + 5 + r, ink) end
          end end
        end
        tx = tx + 8
      end
    end
  end
  local name = P.name or "visitors_planche"
  px.savePng(P.out .. "/" .. name .. ".png", out)
  print("[ok] " .. name .. ".png")
end)
