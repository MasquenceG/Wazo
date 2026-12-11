-- ===========================================================================
-- Wazo : generateur du sprite « egg » (cadre 24x24, 12 frames, 4 tags).
--
--   $ase = "C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1"
--   & $ase lua art\egg\egg.lua --out art\egg        -> ecrit art/egg/egg.pxs
--   .\tools\build-art.ps1 -Only egg                 -> assets/sprites/egg.*
--
-- Oeuf blanc bleute tachete (couleurs fixes e g h + taches T d, jamais de
-- couleur cle : l'oeuf n'est pas recolore), pose sur (12, 22). Forme et
-- lumiere viennent d'un champ de distance (ovale plus pointu en haut), donc
-- l'oeuf reste net quand il penche (wobble) ou que la calotte se souleve.
-- Eclosion : la calotte se souleve, un oisillon brun (comme la robe de depart,
-- rouge-gorge) sort la tete et garde la calotte en chapeau.
-- Les retouches se font ICI : relancer ce script ecrase egg.pxs.
-- ===========================================================================
local px = dofile("/app/lib/pixel.lua")

local W, H = 24, 24
local floor, max, min, sqrt, abs, cos, sin = math.floor, math.max, math.min, math.sqrt, math.abs, math.cos, math.sin
local N4 = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }

local LX, LY, LZ = -0.5, -0.75, 0.75
do local n = sqrt(LX * LX + LY * LY + LZ * LZ); LX, LY, LZ = LX / n, LY / n, LZ / n end

local function clamp(v, a, b) return v < a and a or (v > b and b or v) end

-- ------------------------------------------------------------ formes
-- ovale : demi-hauteur plus grande en haut (pointe) qu'en bas
local EGG = { cx = 12, cy = 14.8, rx = 6.2, rt = 8.6, rb = 7.2 }
local PIVOT_X, PIVOT_Y = 12, 22      -- l'oeuf penche autour de son point de pose
local CAP_X, CAP_Y = 12, 12.5        -- la calotte tourne autour du milieu de la fissure

local function sdOval(x, y, cx, cy, rx, rt, rb)
  local dx, dy = x - cx, y - cy
  local ry = dy < 0 and rt or rb
  local q = sqrt((dx / rx) ^ 2 + (dy / ry) ^ 2)
  local gx, gy = dx / (rx * rx), dy / (ry * ry)
  local g = sqrt(gx * gx + gy * gy)
  if g < 1e-6 then return -min(rx, ry) end
  return (q - 1) * q / g
end
local function sdEgg(x, y) return sdOval(x, y, EGG.cx, EGG.cy, EGG.rx, EGG.rt, EGG.rb) end

-- fissure en zigzag (coordonnees de pixels de l'oeuf droit)
local CRACK = { { 6, 12 }, { 8, 14 }, { 10, 12 }, { 12, 14 }, { 14, 12 }, { 16, 14 }, { 17, 13 } }
local function crackY(x)
  local p = CRACK
  if x <= p[1][1] + 0.5 then return p[1][2] + 0.5 end
  for i = 1, #p - 1 do
    local ax, bx = p[i][1] + 0.5, p[i + 1][1] + 0.5
    if x <= bx then
      local t = (x - ax) / (bx - ax)
      return p[i][2] + 0.5 + (p[i + 1][2] - p[i][2]) * t
    end
  end
  return p[#p][2] + 0.5
end

-- rotation d'un point autour de (ox, oy)
local function rot(x, y, ox, oy, a)
  if a == 0 then return x, y end
  local c, s = cos(a), sin(a)
  local dx, dy = x - ox, y - oy
  return ox + dx * c - dy * s, oy + dx * s + dy * c
end

-- eclairement d'un champ f (volume arrondi de rayon R)
local function light(f, x, y, R)
  local d = f(x, y)
  local e = 0.35
  local gx = f(x + e, y) - f(x - e, y)
  local gy = f(x, y + e) - f(x, y - e)
  local gl = sqrt(gx * gx + gy * gy)
  if gl < 1e-6 then gx, gy = 0, 0 else gx, gy = gx / gl, gy / gl end
  local s = clamp(-d / R, 0, 1)
  local ed = 1 - s
  local nz = sqrt(max(0, 1 - ed * ed))
  return gx * ed * LX + gy * ed * LY + nz * LZ
end

local SHELL = { "h", "g", "e" }
local DOWN = { "d", "T", "t" }   -- duvet de l'oisillon (brun, comme le rouge-gorge de depart)
local function tone(v, ramp)
  if v > 0.62 then return ramp[3] elseif v > 0.22 then return ramp[2] end
  return ramp[1]
end

-- taches de la coquille (pixels de l'oeuf droit) : { x, y }
local SPECKS = { { 9, 9 }, { 10, 9 }, { 14, 8 }, { 15, 12 }, { 15, 13 }, { 8, 15 }, { 11, 17 }, { 12, 17 }, { 15, 18 }, { 12, 11 } }

-- ------------------------------------------------------------ rendu
local function newCv() return {} end
local function put(cv, x, y, ch)
  if x >= 0 and y >= 0 and x < W and y < H then cv[y * W + x] = ch end
end
local function get(cv, x, y) if x >= 0 and y >= 0 and x < W and y < H then return cv[y * W + x] end end

local function line(cv, x0, y0, x1, y1, ch, only)
  local dx, dy = abs(x1 - x0), -abs(y1 - y0)
  local sx, sy = x0 < x1 and 1 or -1, y0 < y1 and 1 or -1
  local err = dx + dy
  while true do
    if not only or only(x0, y0) then put(cv, x0, y0, ch) end
    if x0 == x1 and y0 == y1 then break end
    local e2 = 2 * err
    if e2 >= dy then err = err + dy; x0 = x0 + sx end
    if e2 <= dx then err = err + dx; y0 = y0 + sy end
  end
end

-- oeuf (ou une moitie) : part = "all" | "cap" | "low" ; transformation :
-- rotation a autour de (ox, oy) puis translation (tx, ty)
local function shell(cv, part, a, ox, oy, tx, ty)
  local function toLocal(x, y) return rot(x - tx, y - ty, ox, oy, -a) end
  local function f(x, y) local lx, ly = toLocal(x, y); return sdEgg(lx, ly) end
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      local wx, wy = x + 0.5, y + 0.5
      local lx, ly = toLocal(wx, wy)
      if sdEgg(lx, ly) < 0 then
        local cy = crackY(lx)
        local ok = part == "all" or (part == "cap" and ly < cy) or (part == "low" and ly >= cy)
        if ok then
          local ch = tone(light(f, wx, wy, 3.2), SHELL)
          -- reflet : petite tache haut-gauche
          local hx, hy = (lx - (EGG.cx - 2.7)) / 1.05, (ly - (EGG.cy - 4.9)) / 1.7
          if hx * hx + hy * hy < 1 then ch = "H" end
          -- bord casse en trait sombre
          if part == "low" and ly - cy < 1 then ch = "K" end
          if part == "cap" and cy - ly < 1 then ch = "K" end
          put(cv, x, y, ch)
        end
      end
    end
  end
  -- taches : brun chaud, plus sombre a l'ombre
  for _, s in ipairs(SPECKS) do
    local lx, ly = s[1] + 0.5, s[2] + 0.5
    local cy = crackY(lx)
    local ok = part == "all" or (part == "cap" and cy - ly >= 1) or (part == "low" and ly - cy >= 1)
    if ok then
      local wx, wy = rot(lx, ly, ox, oy, a)
      local x, y = floor(wx + tx), floor(wy + ty)
      local c = get(cv, x, y)
      if c == "e" or c == "g" then put(cv, x, y, "T") elseif c == "h" then put(cv, x, y, "d") end
    end
  end
end

local function crack(cv, a, from, to)
  local pts = {}
  for i = from, to do
    local wx, wy = rot(CRACK[i][1] + 0.5, CRACK[i][2] + 0.5, PIVOT_X, PIVOT_Y, a)
    pts[#pts + 1] = { floor(wx), floor(wy) }
  end
  for i = 1, #pts - 1 do line(cv, pts[i][1], pts[i][2], pts[i + 1][1], pts[i + 1][2], "K", function(x, y) return get(cv, x, y) end) end
end

local function stamp(cv, x0, y0, rows)
  for j, row in ipairs(rows) do
    for i = 1, #row do
      local ch = row:sub(i, i)
      if ch ~= "." then put(cv, x0 + i - 1, y0 + j - 1, ch) end
    end
  end
end

-- tete de l'oisillon (de face), centre (12, hy)
local function chick(cv, hy, eyes, beak, tuft)
  local function f(x, y)
    local dx, dy = (x - 12) / 5.0, (y - hy) / 4.4
    return (sqrt(dx * dx + dy * dy) - 1) * 4.4
  end
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      if f(x + 0.5, y + 0.5) < 0 then
        -- duvet : ombre sombre seulement tout en bas a droite (pas de « barbe »)
        local v = light(f, x + 0.5, y + 0.5, 3)
        put(cv, x, y, v > 0.62 and DOWN[3] or (v > 0.02 and DOWN[2] or DOWN[1]))
      end
    end
  end
  if tuft then
    local top = floor(hy - 4.9) + 1
    stamp(cv, 12, top - 2, { ".T", "T." })
  end
  local ey = floor(hy) - 1
  if eyes == "open" then
    stamp(cv, 9, ey, { "HE", "EE" }); stamp(cv, 13, ey, { "HE", "EE" })
  else
    stamp(cv, 9, ey + 1, { "EE" }); stamp(cv, 13, ey + 1, { "EE" })
  end
  stamp(cv, 8, ey + 2, { "p" }); stamp(cv, 15, ey + 2, { "p" })
  if beak == "open" then stamp(cv, 11, ey + 2, { "oO", "UU" }) else stamp(cv, 11, ey + 2, { "oO" }) end
end

local function outline(cv)
  local add = {}
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      if not cv[y * W + x] then
        for _, d in ipairs(N4) do
          if get(cv, x + d[1], y + d[2]) then add[#add + 1] = y * W + x; break end
        end
      end
    end
  end
  for _, i in ipairs(add) do cv[i] = "K" end
end

-- ------------------------------------------------------------ frames
-- whole = oeuf entier (penche de a) ; crack = segments de fissure ; hole =
-- trou ou pointe le bec ; cap = { tx, ty, a } calotte separee ; head = { hy, yeux, bec }
local FRAMES = {
  { tag = "idle", ms = 1000, list = { { whole = 0 } } },
  { tag = "wobble", ms = 90, list = { { whole = -0.13 }, { whole = 0 }, { whole = 0.13 }, { whole = 0 } } },
  { tag = "crack", ms = 250, list = {
    { whole = 0, crack = { 3, 5 } },
    { whole = 0, crack = { 1, 7 }, hole = true },
  } },
  { tag = "hatch", ms = 110, list = {
    { whole = -0.08, crack = { 1, 7 } },
    { cap = { -0.5, -2.5, -0.12 }, head = { 14.6, "closed" } },
    { cap = { 0.5, -4.2, 0.18 }, head = { 11.8, "closed" } },
    { cap = { 3.5, -4.6, 0.55 }, head = { 10.0, "open" } },
    { head = { 9.4, "open", "open", true } },
  } },
}

local function renderFrame(o)
  local cv = newCv()
  if o.whole then
    shell(cv, "all", o.whole, PIVOT_X, PIVOT_Y, 0, 0)
    if o.crack then crack(cv, o.whole, o.crack[1], o.crack[2]) end
    if o.hole then stamp(cv, 11, 12, { "KK", "oO" }) end
  else
    if o.head then chick(cv, o.head[1], o.head[2], o.head[3], o.head[4]) end
    shell(cv, "low", 0, PIVOT_X, PIVOT_Y, 0, 0)
    local c = o.cap
    if c then shell(cv, "cap", c[3], CAP_X, CAP_Y, c[1], c[2]) end
  end
  outline(cv)
  return cv
end

px.run(function()
  local P = app.params
  local frames, tags = {}, {}
  for _, t in ipairs(FRAMES) do
    local from = #frames + 1
    for i, o in ipairs(t.list) do
      local cv = px.canvas(W, H)
      for k, ch in pairs(renderFrame(o)) do cv.p[k] = ch end
      frames[#frames + 1] = { name = t.tag .. i, ms = t.ms, layers = { { name = "oeuf", cv = cv } } }
    end
    tags[#tags + 1] = { t.tag, from, #frames, "forward" }
  end
  px.writePxs(P.out .. "/egg.pxs", {
    w = W, h = H, scale = 8,
    comment = {
      "Wazo : oeuf (egg), 24x24, 12 frames, pose sur (12, 22) (docs/GDD.md par. 2).",
      "GENERE par art/egg/egg.lua : ne pas retoucher ici (relancer le script ecrase ce fichier).",
    },
    palette = "include ../_palette_wazo.pxs",
    frames = frames, tags = tags,
  })
  print("[ok] egg.pxs : " .. #frames .. " frames, " .. #tags .. " tags")
end)
