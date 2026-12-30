-- ===========================================================================
-- Wazo : les accessoires PORTES (32), dessines pour chacune des 72 frames de
-- l'oiseau, a partir des memes poses que art/bird/bird.lua.
--
--   .\tools\build-wear.ps1              -> assets/wear/wear.png + wear.json
--   .\tools\build-wear.ps1 -Preview     -> + art/preview/wear_*.png
--
-- Pour chaque frame et chaque accessoire : un calque DEVANT l'oiseau et un
-- calque DERRIERE (oreille lointaine, cape vue de face, pan d'echarpe). Les
-- vues de profil, de face et de dos ont leur propre dessin : un pendentif ne se
-- voit pas de dos, une cape couvre le dos. L'aile proche ouverte et le bec
-- passent devant l'accessoire. Ce qui pend ou rebondit (pompon, pans,
-- pendentifs) suit la tete avec une frame de retard.
--
-- Reperes :
--   tete : u vers l'avant (sens du regard), v vers le bas, centre du crane (0,0),
--          rayon 8,5 ; l'oeil occupe v -2..2, donc un chapeau s'arrete a v = -3 ;
--   cou  : anneau autour de la tete, cote corps ; l'angle va de la gorge
--          (negatif) a la nuque (positif), 0 = vers le centre du corps.
-- ===========================================================================
local px = dofile("/app/lib/pixel.lua")
WAZO_BIRD_LIB = true
local bird = dofile(app.params.bird)

local floor, max, min, sqrt, abs, cos, sin, pi = math.floor, math.max, math.min, math.sqrt, math.abs, math.cos, math.sin, math.pi
local W, H, OX, OY = 64, 64, 8, 16 -- toile : cadre 48x48 de l'oiseau en (OX, OY)
local K = "2e1d26"

-- rampes { clair, moyen, sombre, trait }
local R = {
  red = { "f2584e", "c62f3f", "841d3a", "5e1830" },
  gold = { "fff1a8", "ffd84f", "e3a234", "8f5a22" },
  pink = { "ffd6e2", "f7a1bf", "d8668e", "8e3560" },
  lilac = { "d2bef4", "a184d8", "6b51a6", "3f2c6c" },
  grey = { "a59eab", "77707f", "4b4554", "2e1d26" },
  black = { "77707f", "4b4554", "352f40", "221a28" },
  straw = { "f9e8bd", "ecd29b", "c89e5e", "7f5a30" },
  wood = { "d9a066", "a0663d", "66402c", "442a22" },
  green = { "b5dc63", "6cb04a", "3a7d44", "24513f" },
  dkgreen = { "6cb04a", "3a7d44", "24513f", "18352c" },
  white = { "ffffff", "fff6e6", "dccfd2", "8c7480" },
  pearl = { "ffffff", "f3e8f0", "c9b7cc", "7f6a88" },
  blue = { "8ab4f0", "4a78c8", "2c4f99", "1f3166" },
  orange = { "ffb45c", "f08a34", "b85a22", "71351c" },
  silver = { "ffffff", "d8deea", "98a2ba", "565e7a" },
  poppy = { "ff8a6a", "e8503c", "a82c2a", "661a26" },
}

-- ------------------------------------------------------------ toile
local function newL() return {} end
local function put(L, x, y, c)
  x, y = x + OX, y + OY
  if x >= 0 and y >= 0 and x < W and y < H then L[y * W + x] = c end
end
local function get(L, x, y)
  x, y = x + OX, y + OY
  if x >= 0 and y >= 0 and x < W and y < H then return L[y * W + x] end
end

local LX, LY, LZ = -0.48, -0.66, 0.58
local function ballTone(x, y, cx, cy, rx, ry)
  local nx, ny = (x - cx) / rx, (y - cy) / ry
  local d = nx * nx + ny * ny
  local nz = sqrt(max(0, 1 - d))
  local I = nx * LX + ny * LY + nz * LZ
  return I > 0.72 and 1 or (I > 0.12 and 2 or 3)
end
local function ell(x, y, cx, cy, rx, ry, rot)
  local dx, dy = x - cx, y - cy
  if rot then local c, s = cos(rot), sin(rot); dx, dy = dx * c + dy * s, -dx * s + dy * c end
  return (dx / rx) ^ 2 + (dy / ry) ^ 2 < 1
end
local function poly(pts)
  return function(x, y)
    local inside, j = false, #pts
    for i = 1, #pts do
      local a, b = pts[i], pts[j]
      if (a[2] > y) ~= (b[2] > y) and x < (b[1] - a[1]) * (y - a[2]) / (b[2] - a[2]) + a[1] then inside = not inside end
      j = i
    end
    return inside
  end
end

-- piece : fn(x, y) -> couleur ou nil (coordonnees de l'oiseau, centre du
-- pixel) ; trait 1 px autour, K a l'exterieur, sinon dans le ton de la piece.
local function piece(G, L, fn, edge, noEdge, outer)
  local S = {}
  for y = -OY, H - OY - 1 do
    for x = -OX, W - OX - 1 do
      local c = fn(x + 0.5, y + 0.5)
      if c then S[(y + OY) * W + x + OX] = c end
    end
  end
  if not noEdge then
    for i in pairs(S) do
      local x, y = i % W - OX, i // W - OY
      for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
        local nx, ny = x + d[1], y + d[2]
        if not S[(ny + OY) * W + nx + OX] then
          local over = get(L, nx, ny)
          local b = G.C:get(nx, ny)
          put(L, nx, ny, ((over and over ~= K) or (b and b ~= "K")) and edge or (outer or K))
        end
      end
    end
  end
  for i, c in pairs(S) do L[i] = c end
end
-- detail sur ce qui est deja peint
local function dot(L, x, y, c) x, y = floor(x), floor(y); if get(L, x, y) then put(L, x, y, c) end end

-- ------------------------------------------------------------ geometrie d'une frame
local function adiff(a, b) local d = (a - b) % (2 * pi); return d > pi and d - 2 * pi or d end

local function geo(p, prev, tag)
  local _, _, _, info = bird.render(p)
  local side = p.view == "side"
  local G = { p = p, view = p.view, C = info.C, f = info.f, tag = tag, side = side, front = p.view == "front", back = p.view == "back" }
  G.dir = side and p.dir or (p.view == "back" and -1 or 1) -- de dos, tout est en miroir de la vue de face
  G.eyes = info.eyes or {}
  G.up = 0 -- remontee du chapeau en cours (voir UP)
  G.ear = side and (p.dir < 0 and -3 or -1) or 0 -- tete retournee : l'oeil est plus pres du centre
  G.bx, G.by = side and p.bx or 24 + (p.bx - bird.BASE.bx), p.by
  G.brx, G.bry = p.brx, p.bry
  G.hx, G.hy = floor(side and p.hx or G.bx), floor(p.hy) + 0.5
  G.th = math.atan(G.by - G.hy, G.bx - G.hx)
  local lx, ly = prev.hx - p.hx, floor(prev.hy) - floor(p.hy)
  if p.view ~= prev.view or p.mirror ~= prev.mirror or p.dir ~= prev.dir then lx = 0 end
  G.lx = max(-2, min(2, floor(lx + 0.5)))
  G.ly = max(-2, min(2, ly))
  G.air = tag == "fly" or p.oy2 == true
  G.low = side and G.by - G.hy < 7 -- tete baissee (picore, reverence)
  local w = p.wing
  G.open = side and not (w == "fold" or w == "lift")
  return G
end

-- pixel de l'oiseau qui passe devant l'accessoire (aile proche ouverte, bec)
local function hidden(G, x, y)
  local C = G.C
  local function mask(i)
    local o = C.ord[i]
    if not o or o == 0 then return false end
    if C.grp[i] == "beak" then return not G.back end
    return G.open and C.wing and o >= C.wing[1] and o <= C.wing[2]
  end
  if x < 0 or y < 0 or x > 47 or y > 47 then return false end
  local i = y * 48 + x
  if mask(i) then return true end
  if C.c[i] == "K" then -- trait exterieur de l'aile ou du bec
    for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
      local nx, ny = x + d[1], y + d[2]
      if nx >= 0 and ny >= 0 and nx < 48 and ny < 48 and mask(ny * 48 + nx) then return true end
    end
  end
  return false
end

-- ------------------------------------------------------------ outils de tete
-- fn(u, v, s) : u vers l'avant, v vers le bas, s = x ecran (pour la lumiere)
local function hp(G, L, fn, edge, noEdge, outer)
  piece(G, L, function(x, y) return fn((x - G.hx) * G.dir, y - G.hy + G.up, x - G.hx) end, edge, noEdge, outer)
end
local function hd(G, L, u, v, c) -- detail (u, v entiers : colonne 0 = juste devant le centre)
  local x = G.dir > 0 and G.hx + u or G.hx - u - 1
  dot(L, x, floor(G.hy) + v - G.up, c)
end
local function hset(G, L, u, v, c)
  local x = G.dir > 0 and G.hx + u or G.hx - u - 1
  put(L, x, floor(G.hy) + v - G.up, c)
end
local function rim(v0, k) return function(u) return v0 + (k or 1.3) * (1 - (u / 9) ^ 2) end end
local function byX(s, w, r) return s < -w * 0.4 and r[1] or (s > w * 0.42 and r[3] or r[2]) end

-- serre-tete : d'une oreille a l'autre. De profil, il descend derriere l'oeil.
local function headband(G, F, r, vEnd)
  if G.side then
    local c = -2 + (vEnd == -0.5 and G.ear or min(0, G.ear + 1))
    hp(G, F, function(u, v) if u > c - 1 and u < c + 1 and v > -sqrt(74 - u * u) - 1.6 and v < (vEnd or 1) then return u < c and r[1] or r[2] end end, r[4])
  else
    hp(G, F, function(u, v, s)
      local d = sqrt(u * u + v * v)
      if d > 8.4 and d < 10.4 and v < (vEnd or 1) then return (s < 2 and v < -5) and r[1] or r[2] end
    end, r[4])
  end
end

local function garland(G, v0) -- points d'une couronne posee autour du crane
  local q = rim(v0, 1.8)
  return function(u) return q(u) end
end

local HEAD, NECK = {}, {}

HEAD.fluff = function(G, F)
  local r = { "fffbe0", "fff0a0", "e0c35e", "9a7a34" }
  local a, b = -G.lx * G.dir, -G.ly
  for _, m in ipairs({ { -5.5, -12 }, { 4, -12.5 }, { -1, -15 } }) do
    local tx, ty = m[1] - a * 0.9, m[2] - b * 0.6
    hp(G, F, function(u, v)
      local t = max(0, min(1, (v + 8) / (ty + 8)))
      local cx = tx * t * t
      if v <= -8 and v >= ty and abs(u - cx) < 2 - t * 1.1 then return t > 0.6 and r[1] or r[2] end
    end, r[3], false, r[4])
  end
  hp(G, F, function(u, v) if ell(u, v, 0, -8.6, 2.6, 1.5) then return r[2] end end, r[4], true)
end

HEAD.acorn = function(G, F)
  local q = rim(-5, 1.4)
  local r = R.wood
  hp(G, F, function(u, v) if abs(u + 1 + (v + 12) * 0.25) < 1.1 and v > -16 and v < -11 then return u < -1 and r[1] or r[2] end end, r[4])
  hp(G, F, function(u, v, s)
    if ell(u, v, 0, -4, 9.6, 8.8) and v <= q(u) then
      local t = ballTone(s, v, 0, -4, 9.6, 8.8)
      local a, b = floor(u + v + 40) % 4, floor(u - v + 40) % 4
      if a == 0 or b == 0 then t = min(3, t + 1) end
      return r[t]
    end
  end, r[4])
  hp(G, F, function(u, v, s) if v > q(u) - 1.6 and v <= q(u) + 0.6 and abs(u) < 10 then return byX(s, 10, r) end end, r[4])
end

HEAD.straw = function(G, F)
  local r = R.straw
  hp(G, F, function(u, v, s)
    if ell(u, v, 0, -7, 7.4, 7.8) and v < -5 then
      local t = ballTone(s, v, 0, -8, 7.4, 8)
      if floor(v) % 3 == 0 and floor(u + 30) % 2 == 0 then t = min(3, t + 1) end
      return r[t]
    end
  end, r[4])
  hp(G, F, function(u, v, s) if v > -8.5 + 0.8 * (1 - (u / 7) ^ 2) and v < -5 and abs(u) < 7.6 then return byX(s, 7, R.poppy) end end, R.poppy[4], true)
  hp(G, F, function(u, v)
    if ell(u, v, 0, -5, 12.6, 2.5) and not (ell(u, v, 0, -6.4, 7.2, 1.6)) then
      if v > -4 then return r[3] end
      return (floor(u + 40) % 4 == 0) and r[2] or r[1]
    end
  end, r[4])
end

HEAD.wool = function(G, F)
  local q = rim(-4.6, 1.4)
  hp(G, F, function(u, v, s)
    if ell(u, v, 0, -4, 9.4, 10) and v <= q(u) - 2 then
      local band = floor((v - q(u) + 40) / 2) % 3
      local t = ballTone(s, v, 0, -4, 9.4, 10)
      if band == 0 then return R.white[min(3, t + 1)] end
      return R.red[t]
    end
  end, R.red[4])
  hp(G, F, function(u, v, s)
    if v > q(u) - 3.2 and v <= q(u) + 0.4 and abs(u) < 10 then
      if floor(u + 40) % 3 == 0 then return R.red[3] end
      return s < -3 and R.red[1] or R.red[2]
    end
  end, R.red[4])
  local ly = max(-1, G.ly)
  local cx, cy = G.lx, -15.5 + ly
  hp(G, F, function(u, v, s)
    if ell(s, v, cx, cy, 3.5, 3.2) then return R.white[ballTone(s, v, cx, cy, 3.5, 3.2)] end
  end, R.white[4])
  hd(G, F, G.lx * G.dir, -17 + ly, "ffffff")
end

HEAD.beret = function(G, F)
  local r = R.lilac
  local q = rim(-5.4, 1.3)
  hp(G, F, function(u, v, s) if v > q(u) - 1.6 and v <= q(u) + 0.4 and abs(u) < 8.6 then return s < 0 and r[3] or r[4] end end, r[4])
  hp(G, F, function(u, v) if abs(u + 2) < 1 and v > -15 + G.ly * 0.4 and v < -11 + G.ly * 0.4 then return r[2] end end, r[4])
  hp(G, F, function(u, v, s)
    if ell(u, v, -1.8, -9 + G.ly * 0.4, 11, 4.4, 0.16) then return r[ballTone(s, v, -1.8 * G.dir, -8, 11, 6)] end
  end, r[4])
end

-- noeud de ruban : cx, cy en repere ecran ; w demi-largeur, h demi-hauteur
local function ribbonBow(G, L, cx, cy, w, h, r, fly)
  fly = fly or 0
  for _, sd in ipairs({ -1, 1 }) do
    piece(G, L, function(x, y)
      local t = (x - cx) * sd
      local yy = y - cy - fly * t / w
      if t > 0 and t < w and abs(yy) < 0.9 + (h - 0.6) * (t / w) and not (t > w - 1 and abs(yy) > h - 0.8) then
        if abs(yy) < 0.6 and t < w * 0.6 then return r[3] end
        return yy < -0.4 and r[1] or (yy > h * 0.45 and r[3] or r[2])
      end
    end, r[4])
  end
  piece(G, L, function(x, y) if abs(x - cx) < 1.1 and abs(y - cy) < 1.6 then return y < cy and r[1] or r[3] end end, r[4])
end

HEAD.bow = function(G, F)
  local r = R.pink
  local cx, cy = G.hx - 1 * G.dir, G.hy - 9 - G.up
  for _, sd in ipairs({ -1, 1 }) do
    piece(G, F, function(x, y)
      local t = (y - cy) / 6
      if t > 0 and t < 1 and abs(x - cx - sd * (1 + 3.4 * t) - G.lx * t) < 1.1 then return sd < 0 and r[2] or r[3] end
    end, r[4])
  end
  ribbonBow(G, F, cx, cy, 6.6, 3.8, r, -G.ly * 0.5)
end

HEAD.daisies = function(G, F)
  local q = garland(G, -6.4)
  hp(G, F, function(u, v) if abs(v - q(u)) < 1 and abs(u) < 9.4 then return floor(u + 40) % 2 == 0 and R.green[2] or R.green[3] end end, R.green[4])
  local us = G.side and { 7, 2, -3, -8 } or { -8, -4, 0, 4, 8 }
  for i, u in ipairs(us) do
    local v = floor(q(u)) + ((i % 2 == 0) and 0 or -1)
    hp(G, F, function(uu, vv) if ell(uu, vv, u + 0.5, v, 2.1, 2.1) then return (uu > u + 1) and "f3e8f0" or "ffffff" end end, "a98f9c")
    hd(G, F, u, v, "ffd84f")
  end
end

HEAD.holly = function(G, F)
  local q = garland(G, -6.2)
  for i = -4, 4 do
    local u = i * 2.3
    hp(G, F, function(uu, vv)
      local rot = (i % 2 == 0) and 0.7 or -0.7
      if ell(uu, vv, u, q(u) - 0.3, 2.9, 1.5, rot) then return R.dkgreen[vv < q(u) - 0.6 and 1 or 2] end
    end, R.dkgreen[4])
  end
  local function berries(u, v)
    for _, b in ipairs({ { u - 1.5, v }, { u + 1.5, v }, { u, v - 2 } }) do
      hp(G, F, function(uu, vv) if ell(uu, vv, b[1], b[2], 1.6, 1.5) then return R.red[(vv < b[2]) and 1 or 2] end end, R.red[4])
    end
  end
  if G.side then berries(5, q(5)); berries(-5.5, q(5.5)) elseif G.front then berries(0, q(0)) else berries(-6, q(6)); berries(6, q(6)) end
end

HEAD.pumpkin = function(G, F)
  local r = R.orange
  local q = rim(-4.6, 1.4)
  hp(G, F, function(u, v)
    local t = (-13 - v) / 4
    if t > 0 and t < 1 and abs(u + 0.5 + t * t * 2.5) < 1.3 then return u < -0.6 and R.green[2] or R.green[3] end
  end, R.green[4])
  hp(G, F, function(u, v, s)
    local bump = 0.35 * abs(sin(u * pi / 5.2))
    if ell(u, v, 0, -7.5, 10.4, 6.6 + bump) and v <= q(u) then
      local t = ballTone(s, v, 0, -7, 10.4, 6.6)
      for _, k in ipairs({ -6.5, -2.4, 2.4, 6.5 }) do if abs(u - k * sqrt(max(0, 1 - ((v + 7.5) / 7.5) ^ 2))) < 0.55 then t = min(3, t + 1) end end
      return r[t]
    end
  end, r[4])
  hp(G, F, function(u, v) if ell(u, v, 3.2, -13.4, 2.8, 1.4, -0.35) then return v < -13.5 and R.green[1] or R.green[2] end end, R.green[4])
end

HEAD.party = function(G, F)
  local c0 = G.side and -1 or 0
  local tipv = -21
  -- elastique sous le menton
  if not G.back then
    for v = -5, 8 do
      if G.side then
        local u = floor(-3.2 + 2.6 * ((v + 5) / 13))
        local o = G.C.ord[(floor(G.hy) + v) * 48 + (G.dir > 0 and G.hx + u or G.hx - u - 1)]
        if o and o >= G.C.wing[1] and o <= G.C.wing[2] then break end
        hset(G, F, u, v, "fff6e6")
      else
        local w = floor(sqrt(max(0, 74 - v * v)))
        if v > -4 and v < 8 then hset(G, F, w - 1, v, "fff6e6"); hset(G, F, -w, v, "fff6e6") end
      end
    end
  end
  hp(G, F, function(u, v, s)
    local t = (v - tipv) / 15.4
    local w = 7.2 * t
    local base = -5.6 + 1.1 * (1 - ((u - c0) / 7.2) ^ 2)
    if t > 0 and v <= base and abs(u - c0) < w then
      local k = floor((v + (u - c0) * 0.55 + 60) / 2.6) % 3
      local r = k == 0 and R.gold or (k == 1 and R.pink or R.lilac)
      local ss = s - c0 * G.dir
      return ss < -w * 0.35 and r[1] or (ss > w * 0.5 and r[3] or r[2])
    end
  end, R.lilac[4])
  local cx, cy = c0 * G.dir + G.lx, tipv + 0.5 + floor(G.ly * 0.5 + 0.5)
  hp(G, F, function(u, v, s) if ell(s, v, cx, cy, 2.7, 2.6) then return R.white[ballTone(s, v, cx, cy, 2.7, 2.6)] end end, R.white[4])
end

HEAD.earmuffs = function(G, F)
  local r = R.red
  local function muff(L, u0, v0, rx, ry)
    hp(G, L, function(u, v, s)
      local a = math.atan(v - v0, u - u0)
      local k = 1 + 0.09 * cos(a * 6)
      if ell(u, v, u0, v0, rx * k, ry * k) then return R.pink[ballTone(s, v, u0 * G.dir, v0, rx, ry)] end
    end, R.pink[4])
    hp(G, L, function(u, v) if ell(u, v, u0 - 0.6 * G.dir, v0 - 0.6, rx * 0.42, ry * 0.42) then return "ffffff" end end, nil, true)
  end
  headband(G, F, r, -0.5)
  if G.side then muff(F, -2.5 + G.ear, 1.5, 4.1, 4.4)
  else muff(F, -10.6, 1, 3.3, 4.5); muff(F, 10.6, 1, 3.3, 4.5) end
end

HEAD.tophat = function(G, F)
  local r = R.black
  hp(G, F, function(u, v, s)
    local w = 6.6 + 0.6 * abs((v + 12) / 7) ^ 2
    if v > -19 and v < -5.5 and abs(u) < w then
      if v < -18 then return r[1] end
      if v > -10 and v < -7 then return s < -3 and R.red[1] or (s > 3 and R.red[3] or R.red[2]) end
      return s < -w + 2.4 and r[1] or (s > w * 0.4 and r[3] or r[2])
    end
  end, r[4])
  hp(G, F, function(u, v)
    local lift = 0.9 * (u / 10.6) ^ 2
    if ell(u, v + lift, 0, -5.2, 10.8, 1.9) then return v + lift < -5 and r[1] or r[3] end
  end, r[4])
  if not G.back then
    local u = G.side and 3 or 4
    hd(G, F, u, -9, "fff1a8"); hd(G, F, u + 1, -9, "ffd84f"); hd(G, F, u, -8, "ffd84f"); hd(G, F, u + 1, -8, "e3a234")
  end
end

HEAD.tiara = function(G, F, B)
  local r = R.silver
  local q = rim(-5.6, 1.4)
  hp(G, F, function(u, v, s) -- bandeau fin, tout autour du crane
    if abs(u) < 9.2 and v <= q(u) and v > q(u) - 1.9 then return s < 2 and r[1] or r[2] end
  end, r[4])
  local c = G.side and 3 or 0
  local L = F
  local function peak(c0, w, h)
    hp(G, L, function(u, v, s)
      local base = q(u) - 1.6
      local k = abs(u - c0) / w
      if k < 1 and v <= base and v > base - h * (1 - k) then
        return s < c0 * G.dir and r[1] or (k > 0.5 and r[3] or r[2])
      end
    end, r[4])
  end
  peak(c - 4.6, 2.4, 5); peak(c + 4.6, 2.4, 5); peak(c, 3.2, 9)
  if G.back then return end
  local v = floor(q(c)) - 4
  for _, m in ipairs({ { 0, -1, "ffd6e2" }, { -1, 0, "f7a1bf" }, { 0, 0, "d8668e" }, { 0, 1, "8e3560" } }) do hd(G, F, c + m[1], v + m[2], m[3]) end
  hd(G, F, c - 5, floor(q(c - 5)) - 3, "4a95d1"); hd(G, F, c + 4, floor(q(c + 4)) - 3, "4a95d1")
end

local function atSide(G) -- cote de la tete ou se pique une fleur, une barrette
  return G.side and -3 or -6
end

HEAD.note = function(G, F)
  local c = atSide(G)
  local r = R.gold
  local v0 = G.side and -4.6 or -6.4
  hp(G, F, function(u, v) if ell(u, v, c, v0, 4.2, 1.2, G.side and -0.25 or (c > 0 and 0.6 or -0.6)) then return v < v0 - 0.4 and R.lilac[1] or R.lilac[2] end end, R.lilac[4])
  local y = (G.side and -7 or -8.4) + G.ly * 0.5
  piece(G, F, function(xx, yy)
    local s, v = xx - G.hx - c * G.dir, yy - G.hy - y
    if ell(s, v, -1.4, 0, 2.7, 2.1, -0.35) then return r[ballTone(s, v, -1.4, 0, 2.7, 2.1)] end
    if s > 0 and s < 1.6 and v > -9.5 and v < 0.5 then return r[2] end
    if s >= 1.6 and s < 5 and v > -9.5 + (s - 1.6) * 0.9 and v < -6.4 + (s - 1.6) * 1.2 then return r[3] end
  end, r[4])
end

HEAD.lilypad = function(G, F)
  local r = R.green
  hp(G, F, function(u, v)
    local dr = 1.6 * (u / 11) ^ 2
    if ell(u, v - dr, 0, -7.2, 11.4, 2.5) and not (u > 5 and abs(v - dr + 7.4) < (u - 5) * 0.35) then
      if abs(u - (v + 7) * 1.5) < 0.6 or abs(v - dr + 7.2) < 0.5 and floor(u + 40) % 5 < 2 then return r[3] end
      return v - dr < -7.4 and r[1] or r[2]
    end
  end, r[4])
  local c = -1
  for _, m in ipairs({ { -4.6, -10.5, 2.6, 1.6, 0.5 }, { 4.6, -10.5, 2.6, 1.6, -0.5 }, { -2.6, -12, 1.8, 3, -0.45 }, { 2.6, -12, 1.8, 3, 0.45 }, { 0, -12.2, 1.9, 3.6, 0 } }) do
    hp(G, F, function(u, v)
      if ell(u, v, c + m[1], m[2] + 0.6, m[3], m[4], m[5]) then return v < m[2] - 0.8 and "ffffff" or (v < m[2] + 1 and R.pink[1] or R.pink[2]) end
    end, R.pink[3])
  end
  hp(G, F, function(u, v) if ell(u, v, c, -9.4, 1.8, 1.2) then return R.gold[2] end end, R.gold[3])
end

HEAD.mushroom = function(G, F)
  local r = R.red
  hp(G, F, function(u, v) if ell(u, v, 0, -5, 9.2, 1.9) then return floor(u + 40) % 2 == 0 and "dcbf96" or "f9e8bd" end end, R.straw[4])
  hp(G, F, function(u, v, s)
    if ell(u, v, 0, -5.6, 11.4, 10) and v < -5.2 + 0.9 * (1 - (u / 11) ^ 2) - 0.9 then
      for _, m in ipairs({ { -5.5, -9, 1.9, 1.7 }, { 1.2, -12.2, 2.2, 1.6 }, { 6.6, -8, 1.6, 1.7 }, { 0.6, -7.6, 1.5, 1.2 }, { -9.2, -6.6, 1.1, 1 } }) do
        if ell(u, v, m[1], m[2], m[3], m[4]) then return v < m[2] + 0.6 and "ffffff" or "f0dcd4" end
      end
      return r[ballTone(s, v, 0, -5.6, 11.4, 10)]
    end
  end, r[4])
end

HEAD.poppy = function(G, F)
  local c, v0 = G.side and -4 or -7.5, G.side and -6 or -8.5
  local r = R.poppy
  hp(G, F, function(u, v) if ell(u, v, c - 4 * (c > 0 and -1 or 1), v0 + 3.4, 3.4, 1.3, c > 0 and 0.5 or -0.5) then return v < v0 + 3.2 and R.green[1] or R.green[2] end end, R.green[4])
  for _, m in ipairs({ { -2.6, -1.8 }, { 2.6, -1.8 }, { 0, 2.2 } }) do
    hp(G, F, function(u, v, s)
      local x, y = c + m[1], v0 + m[2]
      if ell(u, v, x, y, 3.6, 3.1) then return r[ballTone(s, v, x * G.dir, y, 3.6, 3.1)] end
    end, r[4])
  end
  hp(G, F, function(u, v) if ell(u, v, c, v0 - 0.4, 1.7, 1.6) then return v < v0 - 0.8 and "6b51a6" or "352f40" end end, "221a28")
end

HEAD.catears = function(G, F, B)
  local fur, inn = R.white, R.pink
  local tw = -G.ly
  local function ear(L, u0, lean, w, inner)
    local tip = (G.side and -15.6 or -17) - tw * 0.6
    hp(G, L, function(u, v, s)
      if not G.side and u * u + v * v < 8.5 * 8.5 then return end -- rien sous l'arceau
      local t = (v - tip) / (-6.5 - tip)
      local cx = u0 + lean * (1 - t)
      if t > 0 and t < 1 and abs(u - cx) < w * t ^ (G.side and 1 or 0.85) then
        if inner and t > 0.38 and t < (G.side and 1 or 0.86) and abs(u - cx) < w * (t - (G.side and 0.2 or 0.28)) * 0.75 then return t < 0.7 and inn[1] or inn[2] end
        return (s - cx * G.dir) < 0 and fur[1] or (t > 0.55 and not G.side and fur[3] or fur[2])
      end
    end, fur[4])
  end
  if G.side then
    local e = min(0, G.ear + 1)
    ear(B, 4 + e, 0.8, 3.6, false)
    headband(G, F, inn, 1)
    ear(F, -2 + e, -0.8, 3.9, true)
  else
    ear(F, -5.4, -2, 4.4, not G.back); ear(F, 5.4, 2, 4.4, not G.back)
    headband(G, F, inn, 0)
  end
end

HEAD.xmasstar = function(G, F)
  local r = R.gold
  headband(G, F, R.red, 1)
  local c = G.side and -1.5 or 0
  local cx, cy = floor(c * G.dir + G.lx * 0.5) + 0.5, -14.5 + floor(G.ly * 0.5 + 0.5)
  hp(G, F, function(_, v, s)
    local dx, dy = s - cx, v - cy
    local d = sqrt(dx * dx + dy * dy)
    local a = (math.atan(dy, dx) + pi / 2) % (2 * pi / 5)
    if a > pi / 5 then a = 2 * pi / 5 - a end
    local ro, ri = 7.4, 3.3
    local k = a / (pi / 5)
    local lim = ro * ri * sin(pi / 5) / (ri * sin(pi / 5 - a) + ro * sin(a) + 1e-6)
    if d < lim and k >= 0 then
      if d < 1.6 then return r[1] end
      local lit = dx * LX + dy * LY
      return lit > 1.2 and r[1] or (lit > -1.8 and r[2] or r[3])
    end
  end, r[4])
  ribbonBow(G, F, G.hx + floor(c * G.dir) + 0.5, G.hy - 8.5, 4.2, 2.3, R.red, 0)
end

HEAD.crown = function(G, F)
  local r = R.gold
  local q = rim(-5.4, 1.5)
  local pts = { -7.5, 0, 7.5 }
  local function top(u) -- hauteur au-dessus du bord : 3 grandes pointes, 2 petites
    local h = 3.4
    for _, c in ipairs(pts) do h = max(h, 9.4 - abs(u - c) * 2.5) end
    for _, c in ipairs({ -3.75, 3.75 }) do h = max(h, 6.2 - abs(u - c) * 2.2) end
    return h
  end
  hp(G, F, function(u, v, s)
    if abs(u) < 9.3 and v <= q(u) and v > q(u) - top(u) then
      if v > q(u) - 1 then return r[3] end
      if v < q(u) - 3 and v > q(u) - 4 then return r[3] end
      return s < -4 and r[1] or (s > 5 and r[3] or r[2])
    end
  end, r[4])
  for _, c in ipairs(pts) do -- boules au bout des pointes
    hp(G, F, function(u, v, s) if ell(u, v, c, q(c) - 9.6, 1.5, 1.5) then return s < c * G.dir and v < q(c) - 9.6 and "ffffff" or r[1] end end, r[4])
  end
  for i, c in ipairs({ -7, -3, 0, 3, 7 }) do
    local v, a = floor(q(c)) - 2, i % 2 == 1
    hd(G, F, c, v, a and "f2584e" or "8ab4f0"); hd(G, F, c - 1, v, a and "c62f3f" or "4a78c8")
  end
end

-- ------------------------------------------------------------ outils de cou
-- anneau : pixels a la distance r0..r1 du centre de la tete, cote corps, dans
-- la silhouette (un peu debordante, pour couvrir le trait).
local HALF, NAPE = 1.32, 0.92 -- demi-angle ; de profil, le tour de cou s'arrete a la nuque
local function nape(G) return G.side and NAPE or HALF end
local function ring(G, r0, r1, half, over)
  half = half or HALF
  return function(x, y)
    local dx, dy = x - G.hx, y - G.hy
    local d = sqrt(dx * dx + dy * dy)
    if d < r0 or d > r1 or G.f(x, y) > (over or 0.8) then return end
    local a = adiff(math.atan(dy, dx), G.th)
    if a > -half and a < min(half, nape(G)) then return a, d end
  end
end
local function at(G, a, r) return G.hx + cos(G.th + a) * r, G.hy + sin(G.th + a) * r end
local function band(G, L, r0, r1, r, fn, over)
  local t = ring(G, r0, r1, nil, over)
  piece(G, L, function(x, y)
    local a, d = t(x, y)
    if a then
      if fn then local c = fn(a, d, x, y); if c then return c end end
      return d > r1 - 1 and r[3] or (x < G.hx and r[1] or r[2])
    end
  end, r[4])
end
-- point d'attache sur la poitrine (nil de dos)
local function chest(G, r)
  if G.back then return nil end
  local a = 0
  if G.side then a = G.dir > 0 and max(-1.2, min(-0.7, 1.36 - G.th)) or -0.82 end
  local x, y = at(G, a, r or 9)
  return x, min(y, (r or 9) > 10 and 38.8 or 39) -- rien ne traine par terre quand il picore
end

local function hang(G) return G.lx * 0.6, max(-1, G.ly * 0.5) end

NECK.berries = function(G, F)
  local n = 7
  for i = 0, n - 1 do
    local a = -HALF + 0.12 + i * (HALF + nape(G) - 0.24) / (n - 1)
    local x, y = at(G, a, 8.9)
    x, y = floor(x) + 0.5, floor(y) + 0.5
    local r = i % 2 == 0 and R.red or R.poppy
    piece(G, F, function(xx, yy) if ell(xx, yy, x, y, 1.65, 1.65) then return yy < y and r[1] or r[2] end end, R.red[4])
    put(F, floor(x), floor(y), i % 2 == 0 and "ffb4a2" or r[2])
  end
  local cx, cy = chest(G, 10.6)
  if cx then
    piece(G, F, function(x, y) if ell(x, y, cx - 2.4, cy + 0.6, 2.3, 1.2, 0.5) or ell(x, y, cx + 2.4, cy + 0.6, 2.3, 1.2, -0.5) then return R.green[y < cy + 0.6 and 1 or 2] end end, R.green[4])
  end
end

NECK.bowtie = function(G, F)
  band(G, F, 7.4, 9.2, R.red)
  local cx, cy = chest(G, 9.6)
  if cx then ribbonBow(G, F, floor(cx), floor(cy) + 0.5, G.side and 5 or 6, 3.4, R.red, 0) end
end

NECK.polka = function(G, F)
  local r = R.blue
  local function tone(x, y)
    local a, b = floor(x) - G.hx, floor(y) - floor(G.hy)
    if (a % 4 == 0 and b % 4 == 0) or ((a + 2) % 4 == 0 and (b + 2) % 4 == 0) then return "ffffff" end
    return x < G.hx + (G.side and 3 or -2) and r[1] or r[2]
  end
  local dx = G.lx * 0.7
  if G.back or G.side then -- noeud sur la nuque, pans courts
    local kx, ky = at(G, G.back and 0 or NAPE - 0.05, 9.5)
    local L = F
    for i, m in ipairs(G.back and { { -3.4, 5.5 }, { 3.4, 5.5 } } or { { -5, 2.5 }, { -3.4, 5 } }) do
      piece(G, L, function(x, y)
        local t = max(0, min(1, (y - ky) / (m[2] + G.ly * 0.5)))
        local tx = kx + (m[1] + G.lx) * t
        if y > ky - 0.5 and y < ky + m[2] and abs(x - tx) < 0.8 + t * 1.1 then return i == 1 and r[2] or r[1] end
      end, r[4])
    end
  end
  if not G.back then
    local x1, y1 = at(G, G.side and -1.25 or -0.95, 8)
    local x2, y2 = at(G, G.side and -0.1 or 0.95, 8)
    local x3, y3 = at(G, G.side and (G.low and -1 or -0.72) or 0, (G.low and 13 or (G.side and G.dir < 0 and 15 or 16.5)))
    local tri = poly({ { x1, y1 }, { x2, y2 }, { x3 + dx, y3 } })
    piece(G, F, function(x, y) if tri(x, y) and y < 43 and G.f(x, y) < (G.side and G.dir < 0 and -0.3 or 1.4) then return tone(x, y) end end, r[4])
  end
  band(G, F, 7.2, 9.8, r, function(_, _, x, y) return tone(x, y) end)
  if G.back then local kx, ky = at(G, 0, 9.3); piece(G, F, function(x, y) if ell(x, y, kx, ky, 2, 1.7) then return y < ky and r[1] or r[2] end end, r[4]) end
end

NECK.scarf = function(G, F, B)
  local r = R.red
  local function strip(L, x0, y0, x1, y1, w, sway)
    local len = sqrt((x1 - x0) ^ 2 + (y1 - y0) ^ 2)
    local ux, uy = (x1 - x0) / len, (y1 - y0) / len
    piece(G, L, function(x, y)
      local t = (x - x0) * ux + (y - y0) * uy
      local n = (x - x0) * -uy + (y - y0) * ux - sway * sin(max(0, t) / len * pi * 1.2)
      if t > -1 and t < len and abs(n) < w then
        if t > len - 1.6 then return floor(n + 20) % 2 == 0 and "fff6e6" or nil end
        local k = floor((t + 20) / 2) % 3
        if k == 0 then return "fff6e6" end
        return n * (abs(uy) > abs(ux) and -uy or 1) > w * 0.35 and r[1] or (abs(n) > w - 1 and r[3] or r[2])
      end
    end, r[4])
  end
  -- pan arriere : flotte derriere la nuque
  if G.side then
    local nx, ny = at(G, NAPE - 0.08, 9)
    if G.air then strip(F, nx, ny, nx - 12, ny - 1 + G.ly, 2.3, 1.4 * (G.phase % 2 == 0 and 1 or -1))
    else strip(F, nx + 0.5, ny, nx - 6.5 + G.lx, min(42, ny + 8.5 + G.ly), 2.2, -0.8) end
  elseif G.back then
    local nx, ny = at(G, -0.25, 9)
    strip(F, nx, ny, nx + 1.5 + G.lx, min(43, ny + 11), 2.4, 0.6)
  end
  -- pan avant
  local cx, cy = chest(G, 9)
  if cx then
    if G.front then cx = cx + 3 end
    if G.low then cy = min(cy, 36.5) end
    strip(F, cx - 1, cy, cx - 1.6 + G.lx, min(G.low and 44 or 43, cy + 9.5 + max(-1, G.ly * 0.5)), 2.3, 0.4)
  end
  band(G, F, 7, 10.8, r, function(a, d)
    if floor((a + 4) * 2.6) % 3 == 0 then return d > 9.8 and "dccfd2" or "fff6e6" end
  end, 1.5)
end

NECK.bell = function(G, F)
  band(G, F, 7.4, 9.4, R.red)
  local cx, cy = chest(G, 11.6)
  if not cx then return end
  local hx, hy = hang(G)
  cx, cy = floor(cx + hx * 1.5) + 0.5, floor(cy + hy) + 0.5
  piece(G, F, function(x, y) if ell(x, y, cx, cy, 3.4, 3.3) then return R.gold[ballTone(x, y, cx, cy, 3.4, 3.3)] end end, R.gold[4])
  for i = -2, 2 do dot(F, cx + i, cy + 0.6, R.gold[4]) end
  dot(F, cx, cy + 1.6, K); dot(F, cx, cy + 2.6, K)
end

NECK.heart = function(G, F)
  local r = R.pink
  band(G, F, 7.4, 9.2, R.red)
  local cx, cy = chest(G, 10.8)
  if not cx then return end
  cx, cy = floor(cx), floor(cy)
  ribbonBow(G, F, cx, cy - 0.5, G.side and 5.4 or 6.4, 3, r, 0)
  piece(G, F, function(x, y)
    local dx, dy = abs(x - cx), y - cy
    if (dy < 0.6 and ell(dx, dy, 1.6, -0.6, 1.9, 1.9)) or (dy >= -0.6 and dx + dy * 0.95 < 3.6) then return (x < cx and dy < 0) and R.red[1] or R.red[2] end
  end, R.red[4])
  dot(F, cx - 2, cy - 1, "ffb4a2")
end

NECK.binoculars = function(G, F)
  band(G, F, 7.8, 9.3, R.wood)
  local cx, cy = chest(G, 12.2)
  if not cx then return end
  local hx, hy = hang(G)
  cx, cy = floor(cx + hx) - (G.side and 1 or 0), floor(cy + hy)
  local r = R.black
  for _, sd in ipairs({ -1, 1 }) do
    local x0 = cx + sd * 2.6
    piece(G, F, function(x, y)
      local w = (y < cy - 1) and 1.6 or 2.6
      if abs(x - x0) < w and y > cy - 4 and y < cy + 4 then
        if y > cy + 2.4 then return x < x0 and "c7ecf7" or "4a95d1" end
        return x < x0 - 0.6 and r[1] or (x > x0 + 1 and r[3] or r[2])
      end
    end, r[4])
  end
  piece(G, F, function(x, y) if abs(x - cx) < 1 and abs(y - cy) < 1 then return R.gold[3] end end, nil, true)
end

local function chain(G, F, r, r0)
  local t = ring(G, r0 or 8.2, (r0 or 8.2) + 1.25)
  piece(G, F, function(x, y)
    local a = t(x, y)
    if a then return (floor(x) + floor(y)) % 2 == 0 and r[1] or r[3] end
  end, nil, true)
end

NECK.medal = function(G, F)
  band(G, F, 7.6, 9.6, R.blue, function(_, d) if d < 8.3 then return R.red[2] end end)
  local cx, cy = chest(G, 13)
  if not cx then return end
  local tx, ty = chest(G, 9)
  local hx, hy = hang(G)
  cx, cy = floor(cx + hx) + 0.5, floor(cy + hy) + 0.5
  local tri = poly({ { tx - 3, ty - 0.5 }, { tx + 3, ty - 0.5 }, { cx + 0.8, cy }, { cx - 0.8, cy } })
  piece(G, F, function(x, y) if tri(x, y) then return x < (tx + cx) / 2 and R.blue[2] or R.red[2] end end, R.blue[4])
  piece(G, F, function(x, y) if ell(x, y, cx, cy, 3.6, 3.6) then return R.gold[ballTone(x, y, cx, cy, 3.6, 3.6)] end end, R.gold[4])
  for _, m in ipairs({ { 0, -1 }, { -1, 0 }, { 0, 0 }, { 1, 0 }, { 0, 1 } }) do dot(F, cx + m[1], cy + m[2], m[2] > 0 and R.gold[4] or "ffffff") end
end

NECK.pearls = function(G, F)
  local n = G.side and 8 or 9
  for i = 0, n - 1 do
    local a = -HALF + 0.08 + i * (HALF + nape(G) - 0.16) / (n - 1)
    local x, y = at(G, a, 8.8)
    x, y = floor(x + 0.5), floor(y + 0.5)
    piece(G, F, function(xx, yy) if abs(xx - x) < 1 and abs(yy - y) < 1 then return (xx < x and yy < y) and "ffffff" or (xx > x and yy > y and R.pearl[3] or R.pearl[2]) end end, R.pearl[4])
  end
  local cx, cy = chest(G, 11)
  if not cx then return end
  local hx, hy = hang(G)
  cx, cy = floor(cx + hx * 0.5) + 0.5, floor(cy + hy) + 0.5
  piece(G, F, function(x, y) if ell(x, y, cx, cy, 2.3, 2.3) then return R.pearl[ballTone(x, y, cx, cy, 2.3, 2.3)] end end, R.pearl[4])
end

NECK.cape = function(G, F, B)
  local r = R.red
  local bx, by = G.bx, G.by
  local fold = function(x, y, x0)
    local k = floor(x - x0 + 60) % 5
    return k == 0 and r[3] or (k == 1 and r[1] or r[2])
  end
  if G.side then
    local nx, ny = at(G, NAPE + 0.1, 8.4) -- nuque
    local sx, sy = at(G, -0.25, 8.2)  -- epaule
    local hem
    local flap = G.tag == "hop" and max(0, min(3, 46 - G.oyFeet)) or 0 -- petit saut : le bas se souleve
    if G.air or (G.lift and G.tag ~= "hop") then
      local w = (G.phase % 2 == 0) and 1.5 or -1.5
      hem = poly({ { nx, ny }, { sx, sy }, { bx + 1, by + 1 }, { bx - 9, by + 4 + w }, { bx - 18, by - 1 - w }, { bx - 17, by - 7 - w }, { bx - 8, by - 9 } })
    else
      local l = G.lx
      hem = poly({ { nx - 1, ny - 1 }, { sx, sy }, { bx + 4, by + 2 }, { bx + 2 + l * 0.5, by + 6.6 }, { bx - 3, by + 7.4 - flap * 0.6 }, { bx - 13.6 + l - flap * 0.6, by + 5.4 - flap }, { bx - 12, by - 1 }, { bx - 6, by - 7 } })
    end
    -- repliee, l'aile est entierement sous la cape
    local function wing(x, y)
      if G.open then return false end
      local o = G.C.ord[floor(y) * 48 + floor(x)]
      return o ~= nil and o >= G.C.wing[1] and o <= G.C.wing[2]
    end
    local function inside(x, y)
      if x >= 0 and y >= 0 and x < 48 and y < 48 and wing(x, y) then return true end
      return hem(x, y) and not (not (G.air or G.lift) and G.f(x, y) > 2 and y < by - 1)
    end
    piece(G, F, function(x, y)
      if not inside(x, y) then return end
      if not inside(x, y + 1.6) and y > by - 2 then return R.gold[2] end
      if not inside(x - 0.5, y - 1.5) then return r[1] end
      return fold(x + (y - by) * 0.45, y, bx)
    end, r[4])
  else
    local L = G.back and F or B
    local w = G.brx + (G.back and 0.4 or 4)
    piece(G, L, function(x, y)
      local t = (y - (G.hy + 4)) / (by + (G.back and 7.6 or 9) - G.hy - 4)
      if t < 0 or t > 1 then return end
      if G.back and (x - G.hx) ^ 2 + (y - G.hy) ^ 2 < 72 then return end -- la nuque et le col restent devant
      local hw = G.back and 9.6 + (w - 9.6) * min(1, t * 2.4) + 0.8 * t or 8.5 + (w - 8.5) * min(1, t * 1.25) + 1.5 * t
      if abs(x - bx - G.lx * t) > hw then return end
      if t > 1 - 0.13 - 0.05 * cos((x - bx) * 1.3) then return R.gold[(x < bx) and 1 or 2] end
      if G.front then return x < bx and r[2] or r[3] end
      return fold(x - (x - bx) * 0.25 * (1 - t), y, bx - 2)
    end, r[4])
  end
  -- col d'hermine, agrafe doree devant
  local t = ring(G, 7, 10, nil, 1.2)
  piece(G, F, function(x, y)
    local a, d = t(x, y)
    if a then
      if floor((a + 4) * 5) % 4 == 0 and d > 8 and d < 9 then return K end
      return d > 9 and R.white[3] or (x < G.hx and R.white[1] or R.white[2])
    end
    if G.side and not G.open and x >= 0 and y >= 0 and x < 48 and y < 48 and (x - G.hx) ^ 2 + (y - G.hy) ^ 2 < 72 then
      local o = G.C.ord[floor(y) * 48 + floor(x)]
      if o and o >= G.C.wing[1] and o <= G.C.wing[2] then return R.white[2] end
    end
  end, R.white[4])
  local cx, cy = chest(G, 8.8)
  if cx then piece(G, F, function(x, y) if ell(x, y, floor(cx) + 0.5, floor(cy) + 0.5, 1.9, 1.9) then return y < floor(cy) + 0.5 and R.gold[1] or R.gold[2] end end, R.gold[4]) end
end

NECK.clover = function(G, F)
  chain(G, F, R.gold)
  local cx, cy = chest(G, 12)
  if not cx then return end
  local hx, hy = hang(G)
  cx, cy = floor(cx + hx), floor(cy + hy)
  local r = R.green
  piece(G, F, function(x, y)
    for _, m in ipairs({ { -1.7, -1.7 }, { 1.7, -1.7 }, { -1.7, 1.7 }, { 1.7, 1.7 } }) do
      if ell(x, y, cx + m[1], cy + m[2], 2, 2) then return (m[1] < 0 and m[2] < 0) and r[1] or ((m[1] > 0 and m[2] > 0) and r[3] or r[2]) end
    end
  end, r[4])
  dot(F, cx - 1, cy - 1, r[4]); dot(F, cx, cy, r[4])
end

NECK.locket = function(G, F)
  chain(G, F, R.gold)
  local cx, cy = chest(G, 12.4)
  if not cx then return end
  local hx, hy = hang(G)
  cx, cy = floor(cx + hx) + 0.5, floor(cy + hy) + 0.5
  piece(G, F, function(x, y) if ell(x, y, cx, cy, 3.7, 4.1) then return R.gold[ballTone(x, y, cx, cy, 3.7, 4.1)] end end, R.gold[4])
  for _, m in ipairs({ { -1, -1, "f2584e" }, { 1, -1, "f2584e" }, { -1, 0, "f2584e" }, { 0, 0, "c62f3f" }, { 1, 0, "c62f3f" }, { 0, 1, "841d3a" } }) do dot(F, cx + m[1], cy + m[2], m[3]) end
end

-- ------------------------------------------------------------ toutes les frames
local ORDER_HEAD = { "fluff", "acorn", "straw", "wool", "beret", "bow", "daisies", "holly", "pumpkin", "party", "earmuffs", "tophat", "tiara", "note", "lilypad", "mushroom", "poppy", "catears", "xmasstar", "crown" }
local ORDER_NECK = { "berries", "bowtie", "polka", "scarf", "bell", "heart", "binoculars", "medal", "pearls", "cape", "clover", "locket" }

-- chapeaux remontes pour ne jamais mordre sur les yeux : { profil, tete retournee, face et dos }
local UP = {
  straw = { 1, 1, 2 }, holly = { 0, 1, 2 }, daisies = { 0, 1, 2 }, wool = { 0, 1, 2 },
  acorn = { 0, 0, 1 }, tophat = { 0, 0, 1 }, pumpkin = { 0, 0, 1 }, mushroom = { 0, 0, 1 }, beret = { 0, 0, 1 }, bow = { 0, 0, 1 },
  crown = { 0, 0, 1 }, tiara = { 0, 0, 1 }, lilypad = { 0, 0, 1 },
}

local function frames()
  local out = {}
  for _, a in ipairs(bird.ANIMS) do
    local list = bird.POSES[a[1]]
    local poses = {}
    for i = 1, a[2] do poses[i] = bird.pose(list[i] or list[1]) end
    for i = 1, a[2] do
      local prev = poses[i > 1 and i - 1 or (a[4] == "pingpong" and 2 or a[2])] or poses[i]
      local G = geo(poses[i], prev, a[1])
      G.phase = i
      G.oyFeet = 46 + ((list[i] or {}).oy or 0)
      G.lift = G.side and (list[i] or {}).oy and (list[i] or {}).oy < -3
      out[#out + 1] = { G = G, tag = a[1], i = i, mirror = poses[i].mirror }
    end
  end
  return out
end

local function finish(G, L, mirror, front)
  local o = {}
  for i, c in pairs(L) do
    local x, y = i % W, i // W
    local bx, by = x - OX, y - OY
    local eye = front and G.neck and bx >= 0 and by >= 0 and bx < 48 and by < 48 and G.eyes[by * 48 + bx]
    if not eye and not (front and hidden(G, bx, by)) then
      if mirror then x = 2 * OX + 47 - x end
      if x >= 0 and x < W then o[y * W + x] = c end
    end
  end
  return o
end

px.run(function()
  local P = app.params
  local fr = frames()
  local items = {}
  for _, id in ipairs(ORDER_HEAD) do items[#items + 1] = { "acc.head." .. id, HEAD[id] } end
  for _, id in ipairs(ORDER_NECK) do items[#items + 1] = { "acc.neck." .. id, NECK[id] } end

  -- rendu + dedoublonnage (image rognee identique = un seul rectangle)
  local rects, index, res = {}, {}, {}
  for _, it in ipairs(items) do
    local e = { f = {}, b = {} }
    for n, fg in ipairs(fr) do
      local F, B = newL(), newL()
      local up = UP[it[1]:match("^acc%.head%.(.+)$") or ""]
      fg.G.up = up and up[fg.G.side and (fg.G.dir > 0 and 1 or 2) or 3] or 0
      fg.G.neck = it[1]:find("^acc%.neck") ~= nil
      it[2](fg.G, F, B)
      if P.check then
        local eye, low = 0, 0
        for i in pairs(fg.G.eyes) do local x, y = i % 48, i // 48; if get(F, x, y) and not fg.G.neck and not hidden(fg.G, x, y) then eye = eye + 1 end end
        for i in pairs(F) do if i // W - OY >= 44 then low = low + 1 end end
        if eye > 0 then print(("[oeil] %s frame %d (%s) : %d px"):format(it[1], n, fg.tag, eye)) end
        if low > 0 then print(("[sol] %s frame %d (%s) : %d px"):format(it[1], n, fg.tag, low)) end
      end
      for k, L in pairs({ f = finish(fg.G, F, fg.mirror, true), b = finish(fg.G, B, fg.mirror, false) }) do
        local x0, y0, x1, y1 = W, H, -1, -1
        for i in pairs(L) do local x, y = i % W, i // W; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) end
        if x1 >= 0 then
          local t = {}
          for y = y0, y1 do for x = x0, x1 do t[#t + 1] = L[y * W + x] or "-" end end
          local key = (x1 - x0 + 1) .. ":" .. table.concat(t, ",")
          if not index[key] then rects[#rects + 1] = { w = x1 - x0 + 1, h = y1 - y0 + 1, t = t }; index[key] = #rects end
          e[k][n] = { index[key], x0 - OX, y0 - OY }
        end
      end
    end
    res[#res + 1] = { it[1], e }
    if P.check then
      for n = 1, #fr do for _, k in ipairs({ "f", "b" }) do
        local v = e[k][n]
        if v then
          local q = rects[v[1]]
          local x0, y0 = v[2] + OX, v[3] + OY
          if x0 <= 0 or y0 <= 0 or x0 + q.w >= W or y0 + q.h >= H then print(("[bord] %s frame %d (%s) calque %s"):format(it[1], n, fr[n].tag, k)) end
          local seen, sizes = {}, {}
          for m, c in ipairs(q.t) do
            if c ~= "-" and not seen[m] then
              local stack, size = { m }, 0
              seen[m] = true
              while #stack > 0 do
                local a = table.remove(stack); size = size + 1
                local ax, ay = (a - 1) % q.w, (a - 1) // q.w
                for dy = -1, 1 do for dx = -1, 1 do
                  local bx, by = ax + dx, ay + dy
                  local b = by * q.w + bx + 1
                  if bx >= 0 and by >= 0 and bx < q.w and by < q.h and q.t[b] ~= "-" and not seen[b] then seen[b] = true; stack[#stack + 1] = b end
                end end
              end
              sizes[#sizes + 1] = size
            end
          end
          if #sizes > 1 then table.sort(sizes, function(a, b) return a > b end); print(("[morceaux] %s frame %d (%s %d) calque %s : %s"):format(it[1], n, fr[n].tag, fr[n].i, k, table.concat(sizes, "+"))) end
        end
      end end
    end
  end

  -- rangement en etageres, du plus haut au plus bas
  local ord = {}
  for i = 1, #rects do ord[i] = i end
  table.sort(ord, function(a, b) if rects[a].h ~= rects[b].h then return rects[a].h > rects[b].h end; return a < b end)
  local AW, x, y, sh = 1024, 0, 0, 0
  for _, i in ipairs(ord) do
    local q = rects[i]
    if x + q.w > AW then x = 0; y = y + sh; sh = 0 end
    q.x, q.y = x, y; x = x + q.w; sh = max(sh, q.h)
  end
  local AH = y + sh
  local img = Image(AW, AH, ColorMode.RGB)
  for _, q in ipairs(rects) do
    for n, c in ipairs(q.t) do
      if c ~= "-" then img:drawPixel(q.x + (n - 1) % q.w, q.y + (n - 1) // q.w, px.hex(c)) end
    end
  end
  img:saveAs(P.out .. "/wear.png")

  local o = { '{"frames":' .. #fr .. ',"rects":[' }
  local rs = {}
  for i, q in ipairs(rects) do rs[i] = ("[%d,%d,%d,%d]"):format(q.x, q.y, q.w, q.h) end
  o[#o + 1] = table.concat(rs, ",") .. '],"items":{\n'
  local is = {}
  for i, e in ipairs(res) do
    local function list(t)
      local s, any = {}, false
      for n = 1, #fr do local v = t[n]; if v then any = true; s[n] = ("[%d,%d,%d]"):format(v[1] - 1, v[2], v[3]) else s[n] = "0" end end
      return any and "[" .. table.concat(s, ",") .. "]" or "null"
    end
    is[i] = ('"%s":{"front":%s,"back":%s}'):format(e[1], list(e[2].f), list(e[2].b))
  end
  o[#o + 1] = table.concat(is, ",\n") .. "\n}}\n"
  local fh = io.open(P.out .. "/wear.json", "w"); fh:write(table.concat(o)); fh:close()
  print(("[ok] wear : %d accessoires, %d frames, %d images, atlas %dx%d"):format(#res, #fr, #rects, AW, AH))

  -- planches de revue
  if P.preview then
    local bimg = px.loadImage(P.birdpng)
    -- robe d'essai (mesange) a la place des couleurs cles
    local tint = { ff8080 = "a8cf6a", e04040 = "7ab04a", a02020 = "4d7a3c", ["80a0ff"] = "9cc0f4", ["4060e0"] = "5f8cdc", ["2030a0"] = "38589e",
      ffff90 = "fff0a0", e0e040 = "f4d24e", a0a020 = "c0962c", ff90ff = "9cc0f4", e040e0 = "5f8cdc", a020a0 = "38589e", ["00ff00"] = "7ab04a", ["00ffff"] = "f4d24e" }
    local pc = px.pc
    local show = {}
    if P.frames then for s in string.gmatch(P.frames, "[^,]+") do show[#show + 1] = tonumber(s) end
    else show = { 1, 4, 10, 11, 16, 23, 24, 32, 34, 39, 47, 60, 62, 63 } end
    local function sheet(name, from, to)
      local k, cw, ch = tonumber(P.k or "3"), 56, 60
      local out = Image(#show * cw * k, (to - from + 1) * ch * k, ColorMode.RGB)
      out:clear(pc.rgba(226, 234, 218))
      local function plot(cx, cy, x, y, c) for j = 0, k - 1 do for i = 0, k - 1 do
        local X, Y = (cx * cw + x) * k + i, (cy * ch + y) * k + j
        if X >= 0 and Y >= 0 and X < out.width and Y < out.height then out:drawPixel(X, Y, c) end end end end
      for r = from, to do
        for c, n in ipairs(show) do
          local function layer(v)
            if not v then return end
            local q = rects[v[1]]
            for m, col in ipairs(q.t) do if col ~= "-" then plot(c - 1, r - from, 6 + v[2] + (m - 1) % q.w, 12 + v[3] + (m - 1) // q.w, px.hex(col)) end end
          end
          layer(res[r][2].b[n])
          for yy = 0, 47 do for xx = 0, 47 do
            local v = bimg:getPixel((n - 1) * 48 + xx, yy)
            if pc.rgbaA(v) > 0 then
              local h = ("%02x%02x%02x"):format(pc.rgbaR(v), pc.rgbaG(v), pc.rgbaB(v))
              plot(c - 1, r - from, 6 + xx, 12 + yy, px.hex(tint[h] or h))
            end
          end end
          layer(res[r][2].f[n])
        end
      end
      out:saveAs(P.out .. "/" .. name)
    end
    if P.full then -- une planche par accessoire : les 72 frames, 12 par ligne
      local k, cw, ch, cols = tonumber(P.k or "3"), 64, 64, 12
      for _, e in ipairs(res) do
        local rows = (#fr + cols - 1) // cols
        local out = Image(cols * cw * k, rows * ch * k, ColorMode.RGB)
        out:clear(pc.rgba(226, 234, 218))
        for n = 1, #fr do
          local ox, oy = ((n - 1) % cols) * cw, ((n - 1) // cols) * ch
          local function plot(x, y, c) for j = 0, k - 1 do for i = 0, k - 1 do
            local X, Y = (ox + x) * k + i, (oy + y) * k + j
            if X >= 0 and Y >= 0 and X < out.width and Y < out.height then out:drawPixel(X, Y, c) end end end end
          if ((n - 1) % cols + (n - 1) // cols) % 2 == 0 then for y = 0, ch - 1 do for x = 0, cw - 1 do plot(x, y, pc.rgba(212, 222, 206)) end end end
          local function layer(v)
            if not v then return end
            local q = rects[v[1]]
            for m, col in ipairs(q.t) do if col ~= "-" then plot(OX + v[2] + (m - 1) % q.w, OY + v[3] + (m - 1) // q.w, px.hex(col)) end end
          end
          layer(e[2].b[n])
          for yy = 0, 47 do for xx = 0, 47 do
            local v = bimg:getPixel((n - 1) * 48 + xx, yy)
            if pc.rgbaA(v) > 0 then
              local h = ("%02x%02x%02x"):format(pc.rgbaR(v), pc.rgbaG(v), pc.rgbaB(v))
              plot(OX + xx, OY + yy, px.hex(tint[h] or h))
            end
          end end
          layer(e[2].f[n])
        end
        out:saveAs(P.out .. "/full_" .. e[1]:gsub("^acc%.", "") .. ".png")
      end
    elseif P.only then
      for i, e in ipairs(res) do if e[1]:find(P.only, 1, true) then sheet("wear_only.png", i, i) end end
    else
      for s = 0, 3 do sheet("wear_" .. (s + 1) .. ".png", s * 8 + 1, s * 8 + 8) end
    end
  end
end)
