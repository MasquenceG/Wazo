-- ===========================================================================
-- Wazo : planche avant / apres des visiteurs (outil de revue, rien pour le jeu).
--
--   & $ase lua art\visitors\_compare.lua --out art\preview ph=<dossier des
--     placeholders PNG> new=art\build ids=robin,bluetit k=4 frames=all
--     name=visitors_avant_apres
--
-- ph  : planches 144x24 des placeholders (une par espece, <id>.png), rendues
--       depuis src/core/placeholders/visitors.js (voir docs/ASSETS.md) ;
-- new : dossier des planches construites (visitor.<id>.png, art/build) ;
-- frames = all (6 frames) | first (idle1 seul, plusieurs especes par ligne).
-- Fond : ciel clair puis herbe, comme les decors du jeu. Une ligne par espece :
-- a gauche le placeholder, a droite le vrai sprite.
-- ===========================================================================
local px = dofile("/app/lib/pixel.lua")
local pc = px.pc

px.run(function()
  local P = app.params
  local k = tonumber(P.k or "4")
  local mode = P.frames or "all"
  local ids = {}
  for id in string.gmatch(P.ids or "robin", "[^,]+") do ids[#ids + 1] = id end
  local F = 24
  local nf = (mode == "all") and 6 or 1
  local PAD = 2 * k
  local cellW, cellH = F * k, F * k
  local blockW = nf * cellW
  local perRow = (mode == "all") and 1 or tonumber(P.cols or "4")
  local pairW = blockW * 2 + PAD * 3
  local rows = math.ceil(#ids / perRow)
  local W = perRow * pairW + PAD
  local H = rows * (cellH + PAD) + PAD
  local out = Image(W, H, ColorMode.RGB)
  local sky, sky2 = px.hex("cfe9f2"), px.hex("b9dcea")
  local grass, grass2 = px.hex("8fc46a"), px.hex("7db35a")
  local sep = px.hex("3f6a3a")
  for y = 0, H - 1 do for x = 0, W - 1 do out:drawPixel(x, y, sep) end end

  local function open(path)
    local f = io.open(path, "rb")
    if not f then return nil end
    f:close()
    return px.loadImage(path)
  end

  local function cell(img, fi, x0, y0, ph)
    -- fond de case : ciel sur les 2/3 haut, herbe en bas
    for y = 0, cellH - 1 do
      for x = 0, cellW - 1 do
        local gy = y // k
        local c
        if gy >= 21 then c = ((x // k + gy) % 2 == 0) and grass or grass2
        else c = ph and sky2 or sky end
        out:drawPixel(x0 + x, y0 + y, c)
      end
    end
    if not img then return end
    for y = 0, cellH - 1 do
      for x = 0, cellW - 1 do
        local v = img:getPixel(fi * F + x // k, y // k)
        if pc.rgbaA(v) > 0 then out:drawPixel(x0 + x, y0 + y, v) end
      end
    end
  end

  for i, id in ipairs(ids) do
    local r, c = (i - 1) // perRow, (i - 1) % perRow
    local y0 = PAD + r * (cellH + PAD)
    local x0 = PAD + c * pairW
    local before = open(P.ph .. "/" .. id .. ".png")
    local after = open(P.new .. "/visitor." .. id .. ".png")
    for f = 0, nf - 1 do
      cell(before, f, x0 + f * cellW, y0, true)
      cell(after, f, x0 + blockW + PAD + f * cellW, y0, false)
    end
  end
  local name = P.name or "visitors_avant_apres"
  px.savePng(P.out .. "/" .. name .. ".png", out)
  print("[ok] " .. name .. ".png : " .. #ids .. " especes, x" .. k)
end)
