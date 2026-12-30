-- ===========================================================================
-- Wazo : generateur du sprite « bird » (cadre 48x48, 72 frames, 19 tags).
--
--   $ase = "C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1"
--   & $ase lua art\bird\bird.lua --out art\bird      -> ecrit art/bird/bird.pxs
--   .\tools\build-art.ps1 -Only bird                 -> assets/sprites/bird.*
--   (essai : & $ase lua art\bird\bird.lua --out <dossier> tags=idle,hop
--    ecrit <dossier>/_bird_test.pxs avec ces seules animations)
--
-- Chaque frame est une POSE (table POSES en bas) rendue par la meme
-- construction, de l'arriere vers l'avant :
--   1. aile lointaine (vol) et queue ;
--   2. corps + tete = une seule masse ronde (union lisse de deux ellipses),
--      ombree par une lumiere unique en haut a gauche, en 3 tons de cle ; la
--      tete a son propre reflet ;
--   3. ventre/gorge (cle « belly »), joue et huppe (cle « accent ») ;
--   4. aile proche : repliee = couvertures festonnees + remiges (2 traits) ;
--      ouverte = plumes en eventail ;
--   5. bec ; contour 1 px brun-prune (K) autour de la silhouette ; entre deux
--      pieces qui se recouvrent, le trait est dans le ton SOMBRE de la piece
--      de devant (il suit donc la robe choisie par la joueuse) ;
--   6. pattes, yeux (calque « yeux »), marqueurs d'ancrage (calque « ancres »).
-- Vues de face et de dos pour « spin » et « sulk ».
--
-- Contrat (docs/TECH.md, docs/ASSETS.md) : zones recolorees UNIQUEMENT en
-- couleurs cles (r R 1 / b B 2 / j J 3 / m M 4), pieds sur (24, 46), profil
-- vers la droite, un ^ et un * par frame (aucun pendant le sommeil), rien sur
-- les bords. Les retouches se font ICI (poses, tampons), pas dans le .pxs :
-- relancer ce script ecrase bird.pxs.
-- ===========================================================================
local px = dofile("/app/lib/pixel.lua")

local W, H = 48, 48
local PI = math.pi
local floor, max, min, sqrt, abs, cos, sin = math.floor, math.max, math.min, math.sqrt, math.abs, math.cos, math.sin
local N4 = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }

-- une seule lumiere : haut-gauche, vers l'avant
local LX, LY, LZ = -0.5, -0.75, 0.75
do local n = sqrt(LX * LX + LY * LY + LZ * LZ); LX, LY, LZ = LX / n, LY / n, LZ / n end

-- rampes de cles : { sombre, moyen, clair }
local Z = {
  body = { "1", "R", "r" },
  wing = { "2", "B", "b" },
  belly = { "3", "J", "j" },
  acc = { "4", "M", "m" },
  beak = { "U", "O", "o" },
}

-- ------------------------------------------------------------ geometrie
local function clamp(v, a, b) return v < a and a or (v > b and b or v) end

local function sdEllipse(x, y, cx, cy, rx, ry, rot)
  local dx, dy = x - cx, y - cy
  if rot and rot ~= 0 then
    local c, s = cos(rot), sin(rot)
    dx, dy = dx * c + dy * s, -dx * s + dy * c
  end
  local q = sqrt((dx / rx) ^ 2 + (dy / ry) ^ 2)
  local gx, gy = dx / (rx * rx), dy / (ry * ry)
  local g = sqrt(gx * gx + gy * gy)
  if g < 1e-6 then return -min(rx, ry) end
  return (q - 1) * q / g
end

local function sdCapsule(x, y, ax, ay, bx, by, ra, rb)
  local pax, pay = x - ax, y - ay
  local bax, bay = bx - ax, by - ay
  local h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1)
  local dx, dy = pax - bax * h, pay - bay * h
  return sqrt(dx * dx + dy * dy) - (ra + (rb - ra) * h)
end

local function smin(a, b, k)
  local h = max(k - abs(a - b), 0) / k
  return min(a, b) - h * h * k * 0.25
end

-- eclairement d'un champ de distance f (volume arrondi : rayon de courbure R)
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

-- ------------------------------------------------------------ composition
-- Par pixel : c = caractere, ord = ordre de pose de la piece, grp = groupe
-- (pas de trait entre pieces du meme groupe), zone = rampe (pour le trait
-- sombre), line = la piece recoit un trait la ou elle recouvre une autre.
local Comp = {}
Comp.__index = Comp
local function newComp() return setmetatable({ c = {}, ord = {}, grp = {}, zone = {}, line = {}, n = 0 }, Comp) end
function Comp:part(grp, zone, line)
  self.n = self.n + 1
  return { id = self.n, grp = grp or ("p" .. self.n), zone = zone, line = line ~= false }
end
function Comp:put(P, x, y, ch)
  if x < 0 or y < 0 or x >= W or y >= H then return end
  local i = y * W + x
  self.c[i] = ch; self.ord[i] = P.id; self.grp[i] = P.grp; self.zone[i] = P.zone; self.line[i] = P.line
end
function Comp:get(x, y) if x >= 0 and y >= 0 and x < W and y < H then return self.c[y * W + x] end end
function Comp:fill(P, fn)
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      local ch = fn(x + 0.5, y + 0.5, x, y)
      if ch then self:put(P, x, y, ch) end
    end
  end
end
-- traits entre pieces : sur la piece de devant, dans son ton sombre
function Comp:lines()
  local set = {}
  for i in pairs(self.c) do
    if self.line[i] and self.zone[i] then
      local x, y = i % W, i // W
      for _, d in ipairs(N4) do
        local nx, ny = x + d[1], y + d[2]
        if nx >= 0 and ny >= 0 and nx < W and ny < H then
          local j = ny * W + nx
          if self.c[j] and self.ord[j] < self.ord[i] and self.grp[j] ~= self.grp[i] then
            set[i] = Z[self.zone[i]][1]
            break
          end
        end
      end
    end
  end
  for i, ch in pairs(set) do self.c[i] = ch end
end
-- contour exterieur 1 px (4-voisinage)
function Comp:outline(ch)
  local add = {}
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      if not self.c[y * W + x] then
        for _, d in ipairs(N4) do
          if self:get(x + d[1], y + d[2]) then add[#add + 1] = y * W + x; break end
        end
      end
    end
  end
  for _, i in ipairs(add) do self.c[i] = ch; self.ord[i] = 0; self.grp[i] = "K"; self.zone[i] = nil end
end
-- un pixel isole dans sa zone (aucun voisin du meme ton) prend le ton majoritaire
function Comp:clean(zones)
  local fix = {}
  for i, ch in pairs(self.c) do
    local zn = self.zone[i]
    if zn and zones[zn] then
      local x, y = i % W, i // W
      local same, cnt = 0, {}
      for _, d in ipairs(N4) do
        local j = (y + d[2]) * W + (x + d[1])
        local cj = self.c[j]
        if cj == ch then same = same + 1 end
        if cj and self.zone[j] == zn and cj ~= ch then cnt[cj] = (cnt[cj] or 0) + 1 end
      end
      if same == 0 then
        local best, bn = nil, 1
        for c2, n in pairs(cnt) do if n > bn then best, bn = c2, n end end
        if best then fix[i] = best end
      end
    end
  end
  for i, ch in pairs(fix) do self.c[i] = ch end
end

local function stamp(C, P, x0, y0, rows, flip, onlyOver)
  for j, row in ipairs(rows) do
    local n = #row
    for i = 1, n do
      local ch = row:sub(i, i)
      if ch ~= "." then
        local x = flip and (x0 + n - i) or (x0 + i - 1)
        if not onlyOver or C:get(x, y0 + j - 1) then C:put(P, x, y0 + j - 1, ch) end
      end
    end
  end
end

local function stampL(L, x0, y0, rows, flip)
  for j, row in ipairs(rows) do
    local n = #row
    for i = 1, n do
      local ch = row:sub(i, i)
      if ch ~= "." then
        local x = flip and (x0 + n - i) or (x0 + i - 1)
        local y = y0 + j - 1
        if x >= 0 and y >= 0 and x < W and y < H then L[y * W + x] = ch end
      end
    end
  end
end

-- trait pixel (Bresenham) limite aux pixels de la piece P
local function lineIn(C, P, x0, y0, x1, y1, ch)
  x0, y0, x1, y1 = floor(x0), floor(y0), floor(x1), floor(y1)
  local n = max(abs(x1 - x0), abs(y1 - y0), 1)
  for i = 0, n do
    local x = floor(x0 + (x1 - x0) * i / n + 0.5)
    local y = floor(y0 + (y1 - y0) * i / n + 0.5)
    if x >= 0 and y >= 0 and x < W and y < H and C.ord[y * W + x] == P.id then C.c[y * W + x] = ch end
  end
end

-- ------------------------------------------------------------ poses
local BASE = { bx = 22, by = 35, brx = 11.5, bry = 8.5, hx = 29, hy = 24.5, hr = 8.5 }

local function pose(o)
  o = o or {}
  local b = o.b or { 0, 0, 0, 0 }
  local h = o.h or { 0, 0, 0 }
  local ox, oy = o.ox or 0, o.oy or 0
  return {
    view = o.view or "side",
    mirror = o.mirror or false,
    bx = BASE.bx + b[1] + ox, by = BASE.by + b[2] + oy, brx = BASE.brx + b[3], bry = BASE.bry + b[4],
    hx = BASE.hx + h[1] + ox, hy = BASE.hy + h[2] + oy, hr = BASE.hr + h[3],
    dir = o.headBack and -1 or 1,
    eye = o.eye or "open",
    beak = o.beak or "closed",
    wing = o.wing or "fold",
    wa = o.wa or 0,
    far = o.far,
    tail = o.tail or 0,
    legs = o.legs or ((oy < 0) and "dangle" or "stand"),
    cheek = o.cheek or 1,
    crest = o.crest == nil and "E" or o.crest,
    throat = o.throat or 0,
    ruffle = o.ruffle or 0,
    markers = o.markers == nil and true or o.markers,
    peek = o.peek or false,
    opt = o.opt or {},
  }
end

-- ------------------------------------------------------------ ailes
-- Repere local : u le long de l'aile (epaule -> pointe), v vers le bord de
-- fuite. a = direction de la pointe (radians, y vers le bas).
local WINGS = {
  fold = { sx = 5.5, sy = -2.5, a = PI - 0.22, len = 20, spread = 1.0, cu = 6.5, cru = 8, crv = 4.8 },
  lift = { sx = 5.5, sy = -4.5, a = PI - 0.05, len = 20, spread = 1.1, cu = 6.5, cru = 8, crv = 4.8 },
  up = { sx = 2, sy = -5, a = -PI / 2 - 0.55, len = 17, spread = 2.0, cu = 5, cru = 6, crv = 4.2 },
  mid = { sx = 2, sy = -4, a = PI + 0.08, len = 19, spread = 1.6, cu = 5.5, cru = 6.5, crv = 4.2 },
  down = { sx = 2, sy = -3, a = PI / 2 + 0.55, len = 15, spread = 1.6, cu = 5, cru = 6, crv = 4 },
  out = { sx = 4, sy = -2, a = PI - 0.55, len = 17, spread = 1.8, cu = 5.5, cru = 6.5, crv = 4.2 },
  wave = { sx = 1, sy = -5, a = -PI / 2 + 0.25, len = 15, spread = 1.5, cu = 4.5, cru = 5.5, crv = 3.8 },
  front = { sx = 5, sy = -2, a = PI / 2 - 0.75, len = 13, spread = 1.4, cu = 4.5, cru = 5.5, crv = 3.8 },
}

local function wingFrame(p, kind, wa, far)
  local w = WINGS[kind]
  local a = w.a + (wa or 0)
  local sx, sy = p.bx + w.sx, p.by + w.sy
  -- aile lointaine : epaule plus en avant et plus haut, un peu plus redressee
  if far then sx, sy, a = sx + 4, sy - 1.5, a + 0.3 end
  local ux, uy = cos(a), sin(a)
  local vx, vy = sin(a), -cos(a)
  -- v pointe vers le bas / l'arriere (bord de fuite)
  if vy < -0.2 or (abs(vy) <= 0.2 and vx > 0) then vx, vy = -vx, -vy end
  local function at(u, v) return sx + ux * u + vx * v, sy + uy * u + vy * v end
  local function loc(x, y) local dx, dy = x - sx, y - sy; return dx * ux + dy * uy, dx * vx + dy * vy end
  return w, at, loc, vx, vy
end

-- aile ouverte : plumes en eventail (de la plus en arriere a la plus en avant)
local function drawWingOpen(C, p, kind, wa, far)
  local w, at, loc = wingFrame(p, kind, wa, far)
  for i = 3, 1, -1 do
    local k = i - 1
    local ax, ay = at(3, -0.4 + k * 1.6)
    local bx, by = at(w.len - k * 1.6, 0.2 + k * w.spread * 1.7)
    local _, vc = loc((ax + bx) / 2, (ay + by) / 2)
    local P = C:part(nil, "wing")
    C:fill(P, function(x, y)
      if sdCapsule(x, y, ax, ay, bx, by, 2.4, 1.25) < 0 then
        if far then return "B" end
        local _, vv = loc(x, y)
        if vv < vc - 0.9 then return "b" end
        return "B"
      end
    end)
  end
  local P = C:part(nil, "wing")
  C:fill(P, function(x, y)
    local u, v = loc(x, y)
    local scal = 1 - 0.13 * abs(sin(u * PI / 3.2))
    local du, dv = (u - w.cu) / w.cru, (v - 0.6) / (w.crv * (v > 0.6 and scal or 1))
    if du * du + dv * dv < 1 then
      if far then return "B" end
      if v < 0.6 - w.crv * 0.25 and u < w.cu + w.cru * 0.35 then return "b" end
      return "B"
    end
  end)
end

-- aile repliee : une seule piece (couvertures + remiges), festons et 2 traits
local function drawWingFolded(C, p, kind, wa)
  local w, at, loc, vx, vy = wingFrame(p, kind, wa)
  local cu, cru, crv, len = w.cu, w.cru, w.crv, w.len
  local pax, pay = at(3.5, 1.6)
  local pbx, pby = at(len, 3.0)
  local function inCov(x, y)
    local u, v = loc(x, y)
    local scal = 1 - 0.14 * abs(sin((u - cu) * PI / 3))
    local du = (u - cu) / cru
    local dv = (v - 0.4) / (crv * (v > 0.4 and scal or 1))
    return du * du + dv * dv < 1
  end
  local function inPrim(x, y) return sdCapsule(x, y, pax, pay, pbx, pby, 3.5, 0.8) < 0 end
  local function inWing(x, y) return inCov(x, y) or inPrim(x, y) end
  local P = C:part(nil, "wing")
  C:fill(P, function(x, y)
    if not inWing(x, y) then return nil end
    local u = loc(x, y)
    if u < len - 6 and not inWing(x - vx * 1.6, y - vy * 1.6) then return "b" end
    if not inCov(x, y) and inCov(x - vx, y - vy) then return "2" end -- feston
    return "B"
  end)
  local ax, ay = at(cu + 3.5, 2.9)
  local bx, by = at(len - 2.5, 3.0)
  lineIn(C, P, ax, ay, bx, by, "2")
  ax, ay = at(cu + 5, 4.9)
  bx, by = at(len - 5.5, 4.3)
  lineIn(C, P, ax, ay, bx, by, "2")
end

local function drawWing(C, p, kind, wa, far)
  if not kind then return end
  if (kind == "fold" or kind == "lift") and not far then drawWingFolded(C, p, kind, wa)
  else drawWingOpen(C, p, kind, wa, far) end
end

-- ------------------------------------------------------------ queue
local function drawTail(C, p)
  local a = PI + 0.42 + p.tail * 0.08
  local sx, sy = p.bx - 7, p.by + 0.5
  local ux, uy = cos(a), sin(a)
  local vx, vy = -sin(a), cos(a)
  if vy < 0 then vx, vy = -vx, -vy end
  local function at(u, v) return sx + ux * u + vx * v, sy + uy * u + vy * v end
  local function loc(x, y) local dx, dy = x - sx, y - sy; return dx * ux + dy * uy, dx * vx + dy * vy end
  local len = 10.5
  local ax, ay = at(0, 0)
  local bx, by = at(len, 0)
  local P = C:part(nil, "wing")
  C:fill(P, function(x, y)
    local u, v = loc(x, y)
    if u > len + 0.8 and abs(v - 0.3) < 1.0 then return nil end -- bout echancre
    if sdCapsule(x, y, ax, ay, bx, by, 1.9, 3.2) < 0 then
      if u > 4.5 and abs(v - 0.3) < 0.5 then return "2" end -- deux rectrices
      if v < -1.2 then return "b" end
      return "B"
    end
  end)
end

-- ------------------------------------------------------------ corps
local BODY_T = { 0.88, 0.10 }
local HEAD_T = 0.82
local BELLY_T = { 0.62, -0.05 }
local BODY_R = 6.5
local HEAD_R = 4

local function blobField(bx, by, brx, bry, hx, hy, hr, k)
  return function(x, y)
    return smin(sdEllipse(x, y, bx, by, brx, bry), sdEllipse(x, y, hx, hy, hr, hr), k or 5)
  end
end

local function bodyField(p) return blobField(p.bx, p.by, p.brx, p.bry, p.hx, p.hy, p.hr) end

-- masse ronde ombree ; isBelly(x, y) choisit la rampe du ventre ; eyes = boites
-- {x0, y0, x1, y1} ou le ton sombre est interdit (l'oeil doit ressortir)
local function shadeBlob(C, P, f, hx, hy, hr, isBelly, eyes)
  local function fh(x, y) return sdEllipse(x, y, hx, hy, hr, hr) end
  C:fill(P, function(x, y, ix, iy)
    if f(x, y) >= 0 then return nil end
    local I = light(f, x, y, BODY_R)
    local t1 = BODY_T[1]
    if fh(x, y) < 0 then I = max(I, light(fh, x, y, HEAD_R) - 0.04); t1 = HEAD_T end
    if isBelly(x, y) then
      local t = (I >= BELLY_T[1]) and 3 or ((I >= BELLY_T[2]) and 2 or 1)
      return Z.belly[t]
    end
    local t = (I >= t1) and 3 or ((I >= BODY_T[2]) and 2 or 1)
    if t == 1 then
      for _, e in ipairs(eyes or {}) do
        if ix >= e[1] and ix <= e[3] and iy >= e[2] and iy <= e[4] then t = 2 end
      end
    end
    return Z.body[t]
  end)
  for i, ch in pairs(C.c) do
    if C.ord[i] == P.id then
      C.zone[i] = (ch == "j" or ch == "J" or ch == "3") and "belly" or "body"
    end
  end
  C:clean({ body = true, belly = true })
end

local function eyeBox(p)
  local ex = floor(p.hx) + (p.dir > 0 and 2 or -5)
  local ey = floor(p.hy) - 2
  return ex, ey
end

local function drawBody(C, p)
  local f = bodyField(p)
  local P = C:part("body", "body")
  local dir = p.dir
  local thx, thy = p.hx + 3.2 * dir, p.hy + 6 + p.throat * 0.3
  local trx, try_ = 5 + p.throat * 0.5, 4 + p.throat * 0.6
  local ex, ey = eyeBox(p)
  shadeBlob(C, P, f, p.hx, p.hy, p.hr, function(x, y)
    return sdEllipse(x, y, p.bx + 8, p.by + 1, 8, 9.5) < 0 or sdEllipse(x, y, thx, thy, trx, try_) < 0
  end, { { ex - 1, ey - 1, ex + 4, ey + 5 } })
end

-- plumes ebouriffees (s'ebrouer) : petites meches hors de la silhouette
local function drawRuffle(C, p)
  if p.ruffle == 0 then return end
  local P = C:part("body", "body", false)
  local n = 11
  for i = 0, n - 1 do
    local a = p.ruffle * 0.55 + i * 2 * PI / n
    if sin(a) < 0.5 then
      local cx, cy = p.bx + cos(a) * (p.brx + 0.6), p.by + sin(a) * (p.bry + 0.6)
      if a % (2 * PI) > PI and cos(a) > 0.2 then cx, cy = p.hx + cos(a) * (p.hr + 0.6), p.hy + sin(a) * (p.hr + 0.6) end
      local ch = (sin(a) < -0.3) and "r" or "R"
      C:put(P, floor(cx), floor(cy), ch)
      C:put(P, floor(cx + cos(a) * 1.3), floor(cy + sin(a) * 1.3), ch)
    end
  end
end

local function drawCheek(C, p, level)
  if level == 0 then return end
  local ex = floor(p.hx) + (p.dir > 0 and 1 or -3)
  local ey = floor(p.hy) + 4
  local P = C:part("body", "acc", false)
  local rows = level >= 2 and { "mMMM", ".MMM" } or { "mMM", "MMM" }
  local w = #rows[1]
  local x0 = p.dir > 0 and (ex - 1) or (ex - w + 2)
  stamp(C, P, x0, ey, rows, p.dir < 0, true)
end

-- huppe : posee sur le crane, penchee vers l'arriere
local CRESTS = {
  E = { ".mm..", "mMMm.", "..mMm", "...M4" },
  flat = { "mmM..", ".MMM4" },
  front = { "m.m", "MmM", ".M." },
}

local function drawCrest(C, p, cx, flip)
  if not p.crest then return end
  local f = bodyField(p)
  local rows = CRESTS[p.crest] or CRESTS.E
  cx = cx or (floor(p.hx) - (p.dir > 0 and 2 or 0))
  local top = 0
  for y = 0, H - 1 do if f(cx + 0.5, y + 0.5) < 0 then top = y; break end end
  local P = C:part("crest", "acc")
  local w = #rows[1]
  local x0 = (p.crest == "front") and (cx - 1) or (cx - 3)
  if flip == nil then flip = p.dir < 0 end
  if flip and p.crest ~= "front" then x0 = cx - w + 4 end
  stamp(C, P, x0, top - #rows + 1, rows, flip)
end

local BEAKS = {
  closed = { dy = -1, rows = { "oOO.", "OOOO", "UUU." } },
  open = { dy = -2, rows = { "oOO.", "OOOO", "kk..", "UUU." } },
  wide = { dy = -3, rows = { "oOO.", "OOOO", "kk..", "kp..", "UUU." } },
  down = { dy = -1, rows = { "oO..", "OOO.", ".OU.", "..U." } },
  tuck = { dy = 1, rows = { "oO", "UU" } },
}

local function drawBeak(C, p)
  local b = BEAKS[p.beak] or BEAKS.closed
  local y0 = floor(p.hy) + b.dy
  local f = bodyField(p)
  local row = floor(p.hy)
  local P = C:part("beak", "beak")
  local inset = (p.beak == "tuck") and 2 or 0
  if p.dir > 0 then
    local edge = 0
    for x = W - 1, 0, -1 do if f(x + 0.5, row + 0.5) < 0 then edge = x; break end end
    stamp(C, P, edge + 1 - inset, y0, b.rows, false)
  else
    local edge = W - 1
    for x = 0, W - 1 do if f(x + 0.5, row + 0.5) < 0 then edge = x; break end end
    stamp(C, P, edge - #b.rows[1] + inset, y0, b.rows, true)
  end
end

local function lowest(C, x)
  for y = H - 1, 0, -1 do if C:get(x, y) then return y end end
  return nil
end

local function drawLegs(L, C, p, xs)
  xs = xs or { 21, 26 }
  if p.legs == "stand" then
    for k, x in ipairs(xs) do
      local yb = lowest(C, x) or 43
      for y = yb + 1, 45 do L[y * W + x] = "U" end
      local toe = (k == #xs) and "O" or "U"
      L[46 * W + x - 1] = "U"; L[46 * W + x] = toe; L[46 * W + x + 1] = toe
    end
  elseif p.legs == "dangle" then
    for _, x in ipairs({ floor(p.bx) - 1, floor(p.bx) + 3 }) do
      local yb = lowest(C, x) or floor(p.by + p.bry)
      L[(yb + 1) * W + x] = "U"; L[(yb + 2) * W + x] = "U"
      L[(yb + 3) * W + x] = "O"; L[(yb + 3) * W + x + 1] = "O"
    end
  elseif p.legs == "tuck" then
    for _, x in ipairs({ floor(p.bx) - 1, floor(p.bx) + 3 }) do
      local yb = lowest(C, x) or floor(p.by + p.bry)
      L[(yb + 1) * W + x] = "U"; L[(yb + 1) * W + x + 1] = "O"
    end
  elseif p.legs == "toes" then
    for _, x in ipairs(xs) do L[46 * W + x] = "O"; L[46 * W + x + 1] = "U" end
  end
end

-- yeux (calque « yeux »), coin haut-gauche de la boite 4x5
local EYES = {
  open = { ".EE.", "EHHE", "EHEE", "EEEE", ".EE." },
  half = { "....", "kkkk", "EHEE", "EEEE", ".EE." },
  closed = { "....", "....", "....", "kEEk", "...." },
  happy = { "....", ".EE.", "E..E", "....", "...." },
  sleep = { "....", "....", "E..E", ".EE.", "...." },
  dizzy = { ".EE.", "E..E", "E.HE", "E.EE", ".EE." },
  dizzy2 = { ".EE.", "EE.E", "EH.E", "E..E", ".EE." },
}

local function drawEye(L, p, ex, ey, flip)
  local rows = EYES[p.eye] or EYES.open
  stampL(L, ex, ey, rows, flip)
end

-- marqueurs : ^ = haut du crane (milieu du bas d'un chapeau), * = cou
local function markersAt(A, f, hx, hy, hr, neckDx)
  local x = floor(hx)
  for y = 0, H - 1 do if f(x + 0.5, y + 0.5) < 0 then A[y * W + x] = "^"; break end end
  A[min(47, floor(hy + hr + 3)) * W + x + neckDx] = "*"
end

-- ------------------------------------------------------------ vue de profil
local function renderSide(p)
  local C = newComp()
  if p.far then drawWing(C, p, p.far, p.wa, true) end
  drawTail(C, p)
  drawBody(C, p)
  drawRuffle(C, p)
  drawCheek(C, p, p.cheek)
  drawCrest(C, p)
  local w0 = C.n
  drawWing(C, p, p.wing, p.wa, false)
  C.wing = { w0 + 1, C.n } -- pieces de l'aile proche (masque des accessoires, wear.lua)
  drawBeak(C, p)
  C:lines()
  C:outline("K")
  local corps = {}
  for i, ch in pairs(C.c) do corps[i] = ch end
  drawLegs(corps, C, p)
  local yeux = {}
  local ex, ey = eyeBox(p)
  drawEye(yeux, p, p.dir > 0 and ex or ex + 1, ey, p.dir < 0)
  if p.dir < 0 then -- tete retournee : l'aile relevee passe devant l'oeil
    for i in pairs(yeux) do local o = C.ord[i]; if o and o >= C.wing[1] and o <= C.wing[2] then yeux[i] = nil end end
  end
  local ancres = {}
  if p.markers then markersAt(ancres, bodyField(p), p.hx, p.hy, p.hr, p.dir) end
  return corps, yeux, ancres, { C = C, f = bodyField(p), eyes = yeux }
end

-- ------------------------------------------------------------ vue de face
local function renderFront(p)
  local C = newComp()
  local cx = 24 + (p.bx - BASE.bx)
  local by, hy, hr = p.by, p.hy, p.hr
  local brx, bry = p.brx - 1.5, p.bry
  local f = blobField(cx, by, brx, bry, cx, hy, hr, 3)
  local fp = { bx = cx, by = by, brx = brx, bry = bry, hx = cx, hy = hy, hr = hr, crest = p.crest and "front", dir = 1 }
  local P = C:part("body", "body")
  local hyf = floor(hy)
  shadeBlob(C, P, f, cx, hy, hr, function(x, y)
    return sdEllipse(x, y, cx, by + 1.5, 6.5, 7.5) < 0 or sdEllipse(x, y, cx, hy + 5.5, 4.5, 3) < 0
  end, { { floor(cx) - 7, hyf - 3, floor(cx) + 6, hyf + 3 } })
  -- joues
  local PA = C:part("body", "acc", false)
  stamp(C, PA, floor(cx) - 7, hyf + 3, { "mM" }, false, true)
  stamp(C, PA, floor(cx) + 5, hyf + 3, { "Mm" }, false, true)
  -- ailes sur les flancs
  for _, s in ipairs({ -1, 1 }) do
    local wx, wy = cx + s * (brx - 1.2), by + 0.5
    local PW = C:part(nil, "wing")
    C:fill(PW, function(x, y)
      if sdEllipse(x, y, wx, wy, 3.4, 6.8, -s * 0.22) < 0 then
        if (x - wx) * s < -0.6 and y < wy then return "b" end
        return "B"
      end
    end)
  end
  drawCrest(C, fp, floor(cx), false)
  local PB = C:part("beak", "beak")
  stamp(C, PB, floor(cx) - 1, hyf + 1, { "oO", "OU" })
  C:lines()
  C:outline("K")
  local corps = {}
  for i, ch in pairs(C.c) do corps[i] = ch end
  local legs = { floor(cx) - 3, floor(cx) + 2 }
  if p.legs == "stand" then
    for _, x in ipairs(legs) do
      local yb = lowest(C, x) or 43
      for y = yb + 1, 45 do corps[y * W + x] = "U" end
      corps[46 * W + x - 1] = "U"; corps[46 * W + x] = "O"; corps[46 * W + x + 1] = "U"
    end
  else
    for _, x in ipairs(legs) do
      local yb = lowest(C, x) or 43
      corps[(yb + 1) * W + x] = "U"; corps[(yb + 2) * W + x] = "O"
    end
  end
  local yeux = {}
  local fe = { eye = p.eye }
  drawEye(yeux, fe, floor(cx) - 6, hyf - 3, false)
  drawEye(yeux, fe, floor(cx) + 2, hyf - 3, true)
  local ancres = {}
  if p.markers then markersAt(ancres, f, cx, hy, hr, 0) end
  return corps, yeux, ancres, { C = C, f = f, eyes = yeux }
end

-- ------------------------------------------------------------ vue de dos
local function renderBack(p)
  local C = newComp()
  local cx = 24 + (p.bx - BASE.bx)
  local by, hy, hr = p.by, p.hy, p.hr
  local brx, bry = p.brx - 1, p.bry
  local f = blobField(cx, by, brx, bry, cx, hy, hr, 2.5)
  local fp = { bx = cx, by = by, brx = brx, bry = bry, hx = cx, hy = hy, hr = hr, crest = p.crest and "front", dir = 1 }
  local P = C:part("body", "body")
  shadeBlob(C, P, f, cx, hy, hr, function() return false end, {})
  -- queue vers le bas (sous la pointe des ailes)
  local PT = C:part(nil, "wing")
  C:fill(PT, function(x, y)
    if sdCapsule(x, y, cx, by + 3, cx, by + 7.6, 2.0, 2.6) < 0 then
      if abs(x - cx) < 0.6 and y > by + 5 then return "2" end
      if x < cx - 1.2 then return "b" end
      return "B"
    end
  end)
  -- ailes repliees : des epaules vers le croupion, pointes croisees
  for _, s in ipairs({ 1, -1 }) do
    local ax, ay = cx + s * (brx - 4.2), by - 3
    local bx2, by2 = cx - s * 1.0, by + 6.5
    local PW = C:part(nil, "wing")
    C:fill(PW, function(x, y)
      if f(x, y) < 0.6 and sdCapsule(x, y, ax, ay, bx2, by2, 3.6, 1.3) < 0 then
        -- bord exterieur-haut eclaire (lumiere a gauche : surtout l'aile gauche)
        if s < 0 and sdCapsule(x + 1.6, y + 0.8, ax, ay, bx2, by2, 3.6, 1.3) >= 0 then return "b" end
        if s > 0 and y < ay - 1 then return "b" end
        return "B"
      end
    end)
    -- un trait de remige
    lineIn(C, PW, ax - s * 0.5, ay + 2.5, bx2 + s * 1.0, by2 - 1.5, "2")
  end
  drawCrest(C, fp, floor(cx), false)
  if p.peek then
    -- bec qui depasse a gauche : il boude mais jette un oeil
    local PB = C:part("beak", "beak")
    local row = floor(hy)
    local left = W
    for x = 0, W - 1 do if f(x + 0.5, row + 0.5) < 0 then left = x; break end end
    stamp(C, PB, left - 3, row, { "oOOO", ".UUU" })
  end
  C:lines()
  C:outline("K")
  local corps = {}
  for i, ch in pairs(C.c) do corps[i] = ch end
  for _, x in ipairs({ floor(cx) - 4, floor(cx) + 3 }) do
    if p.legs == "stand" then
      local yb = lowest(C, x) or 43
      for y = yb + 1, 45 do corps[y * W + x] = "U" end
      corps[46 * W + x] = "O"
    else
      local yb = lowest(C, x) or 43
      corps[(yb + 1) * W + x] = "U"; corps[(yb + 2) * W + x] = "O"
    end
  end
  local yeux = {}
  local ancres = {}
  if p.markers then markersAt(ancres, f, cx, hy, hr, 0) end
  return corps, yeux, ancres, { C = C, f = f }
end

local function render(p)
  local corps, yeux, ancres, info
  if p.view == "front" then corps, yeux, ancres, info = renderFront(p)
  elseif p.view == "back" then corps, yeux, ancres, info = renderBack(p)
  else corps, yeux, ancres, info = renderSide(p) end
  if p.mirror then
    local function flipT(t)
      local o = {}
      for i, ch in pairs(t) do local x, y = i % W, i // W; o[y * W + (W - 1 - x)] = ch end
      return o
    end
    corps, yeux, ancres = flipT(corps), flipT(yeux), flipT(ancres)
  end
  return corps, yeux, ancres, info -- info : non retournee par le miroir
end

-- ------------------------------------------------------------ animations
local ANIMS = {
  { "idle", 4, 220, "pingpong" },
  { "blink", 2, 90 },
  { "hop", 4, 70 },
  { "fly", 4, 70 },
  { "eat", 4, 110 },
  { "pet", 4, 150, "pingpong" },
  { "happy", 4, 90 },
  { "sing", 3, 140, "pingpong" },
  { "sleep", 2, 700, "pingpong" },
  { "sulk", 2, 450, "pingpong" },
  { "bathe", 4, 90 },
  { "shake", 4, 60 },
  { "preen", 4, 140 },
  { "yawn", 3, 180 },
  { "dizzy", 4, 100 },
  { "dance", 6, 110 },
  { "bow", 4, 160 },
  { "spin", 6, 70 },
  { "wave", 4, 140 },
}

-- b = { dx, dy, drx, dry } corps ; h = { dx, dy, dr } tete ; ox/oy = tout l'oiseau
local POSES = {
  idle = {
    {},
    { b = { 0, -0.3, 0.2, 0.3 } },
    { b = { 0, -0.5, 0.4, 0.5 }, h = { 0, -0.5, 0 } },
    { b = { 0, -0.7, 0.5, 0.7 }, h = { 0, -1, 0 }, tail = 1 },
  },
  blink = { { eye = "half" }, { eye = "closed" } },
  hop = {
    { oy = 1, b = { 0, 0, 0.8, -0.5 }, h = { 0, 0.5, 0 }, legs = "stand" },
    { oy = -3, b = { 0, 0, -0.4, 0.4 }, tail = 2 },
    { oy = -5, legs = "tuck", tail = 2, wing = "lift" },
    { oy = 1, b = { 0, 0, 0.8, -0.5 }, legs = "stand" },
  },
  fly = {
    { oy = -8, legs = "tuck", wing = "up", far = "up", tail = 2, h = { 1, 1, 0 } },
    { oy = -9, legs = "tuck", wing = "mid", far = "mid", tail = 2, h = { 1, 1, 0 } },
    { oy = -8, legs = "tuck", wing = "down", far = "down", tail = 1, h = { 1, 1, 0 } },
    { oy = -7, legs = "tuck", wing = "mid", far = "mid", tail = 1, h = { 1, 1, 0 } },
  },
  eat = {
    { h = { 2, 2, 0 }, b = { 0.5, 0, 0, 0 }, tail = 1 },
    { ox = -2, h = { 6, 8.5, 0 }, b = { 1, 0.5, 0, 0 }, beak = "down", tail = 4, eye = "closed" },
    { ox = -2, h = { 6, 7, 0 }, b = { 1, 0.5, 0, 0 }, beak = "down", tail = 3 },
    { h = { 1, 1, 0 }, tail = 1 },
  },
  pet = {
    { b = { 0, -0.8, 1.5, 1 }, h = { 0, 1, 0.3 }, eye = "happy", cheek = 2 },
    { b = { 0, -1, 1.8, 1.2 }, h = { -1, 1, 0.3 }, eye = "happy", cheek = 2 },
    { b = { 0, -1, 2, 1.3 }, h = { -1, 2, 0.4 }, eye = "happy", cheek = 2 },
    { b = { 0, -1.1, 2.2, 1.4 }, h = { 0, 2, 0.4 }, eye = "happy", cheek = 2, tail = 1 },
  },
  happy = {
    { oy = 1, b = { 0, 0, 0.6, -0.4 }, wing = "up", far = "up", eye = "happy", beak = "open", legs = "stand" },
    { oy = -5, wing = "up", far = "up", eye = "happy", beak = "open", tail = 2 },
    { oy = -6, legs = "tuck", wing = "down", far = "down", eye = "happy", beak = "open", tail = 1 },
    { wing = "mid", far = "mid", eye = "happy" },
  },
  sing = {
    { h = { 0, -1, 0 }, beak = "open", throat = 1 },
    { h = { 0, -1, 0 }, beak = "open", throat = 1.6, eye = "happy" },
    { h = { 1, -2, 0 }, beak = "wide", throat = 2.2, eye = "happy" },
  },
  sleep = {
    { b = { 0, 0.6, 1.6, 1.1 }, h = { -1, 5, 0.3 }, eye = "sleep", beak = "tuck", legs = "toes", markers = false, cheek = 0, crest = "flat", tail = -1 },
    { b = { 0, 0.4, 2.0, 1.4 }, h = { -1, 5, 0.4 }, eye = "sleep", beak = "tuck", legs = "toes", markers = false, cheek = 0, crest = "flat", tail = -1 },
  },
  sulk = {
    { view = "back", b = { 0, -0.5, 1.2, 1 }, h = { 0, 1, 0 }, peek = true },
    { view = "back", b = { 0, -0.8, 1.8, 1.4 }, h = { 0, 1.5, 0.2 }, peek = true },
  },
  bathe = {
    { oy = 2, legs = "none", wing = "out", far = "out", wa = 0.45, h = { 1, 1, 0 }, eye = "happy" },
    { oy = 2, legs = "none", wing = "up", far = "up", eye = "closed" },
    { oy = 2, legs = "none", wing = "out", far = "out", wa = 0.45, h = { 2, 3, 0 }, beak = "down", eye = "closed" },
    { oy = 2, legs = "none", wing = "mid", far = "mid", eye = "happy" },
  },
  shake = {
    { b = { -0.5, 0, 0.8, 0.5 }, h = { 1.5, 0, 0 }, eye = "closed", ruffle = 1, wing = "lift", tail = 1 },
    { b = { 1, 0, 0.8, 0.5 }, h = { -1, 0, 0 }, eye = "closed", ruffle = 2 },
    { b = { -0.5, 0, 0.8, 0.5 }, h = { 1.5, -1, 0 }, eye = "closed", ruffle = 3, wing = "lift", tail = 1 },
    { ruffle = 4, eye = "happy" },
  },
  preen = {
    { headBack = true, h = { -5, 1, 0 }, wing = "lift" },
    { headBack = true, h = { -6, 3, 0 }, beak = "down", wing = "lift", eye = "closed" },
    { headBack = true, h = { -5, 2, 0 }, wing = "lift", eye = "closed" },
    { headBack = true, h = { -3, 0, 0 } },
  },
  yawn = {
    { beak = "open", eye = "half", h = { 0, -1, 0 } },
    { beak = "wide", eye = "closed", h = { 0, -2, 0 }, b = { 0, -0.5, 0.5, 0.5 } },
    { beak = "open", eye = "sleep", h = { 0, -1, 0 } },
  },
  dizzy = {
    { h = { 1, 0, 0 }, eye = "dizzy", beak = "open" },
    { h = { 0, 1, 0 }, b = { 1, 0, 0, 0 }, eye = "dizzy2" },
    { h = { -1, 0, 0 }, eye = "dizzy", beak = "open" },
    { h = { 0, -1, 0 }, b = { -0.5, 0, 0, 0 }, eye = "dizzy2", tail = 1 },
  },
  dance = {
    { b = { -0.5, 0, 0, 0 }, h = { -1, 0, 0 }, wing = "lift", eye = "happy", tail = 1 },
    { oy = -2, wing = "up", far = "up", eye = "happy", beak = "open" },
    { b = { 1, 0, 0, 0 }, h = { 1, 0, 0 }, eye = "happy" },
    { b = { 1, 0, 0, 0 }, h = { 2, 1, 0 }, wing = "lift", eye = "happy", beak = "open" },
    { oy = -2, wing = "up", far = "up", eye = "happy" },
    { b = { -1, 0, 0, 0 }, eye = "happy", tail = 1 },
  },
  bow = {
    { wing = "lift", tail = 1 },
    { h = { 2, 3, 0 }, b = { 0.5, 0.5, 0, 0 }, tail = 3, wing = "lift", eye = "closed" },
    { h = { 3, 6, 0 }, b = { 1, 1, 0, 0 }, tail = 5, eye = "closed" },
    { h = { 1, 3, 0 }, tail = 3, eye = "happy", cheek = 2 },
  },
  spin = { { oy = -1 }, { view = "front", oy = -2 }, { mirror = true, oy = -3 }, { view = "back", oy = -2 }, { oy = -1 }, {} },
  wave = {
    { wing = "wave", wa = -0.6, eye = "happy", cheek = 2 },
    { wing = "wave", wa = -0.28, eye = "happy", beak = "open", h = { 0, -1, 0 }, cheek = 2 },
    { wing = "wave", wa = 0.02, eye = "happy", beak = "open", h = { 0, -1, 0 }, b = { 0, -0.5, 0.3, 0.3 }, cheek = 2 },
    { wing = "wave", wa = -0.28, eye = "happy", cheek = 2 },
  },
}

-- ------------------------------------------------------------ ecriture
local function toCv(t)
  local cv = px.canvas(W, H)
  for i, ch in pairs(t) do cv.p[i] = ch end
  return cv
end

-- art/acc/wear.lua charge ce fichier pour connaitre les poses, sans rien ecrire
if WAZO_BIRD_LIB then
  return { render = render, pose = pose, ANIMS = ANIMS, POSES = POSES, BASE = BASE }
end

px.run(function()
  local P = app.params
  local want = nil
  if P.tags then
    want = {}
    for t in string.gmatch(P.tags, "[^,]+") do want[t] = true end
  end
  local frames, tags = {}, {}
  for _, a in ipairs(ANIMS) do
    if not want or want[a[1]] then
      local from = #frames + 1
      local list = POSES[a[1]]
      for i = 1, a[2] do
        local corps, yeux, ancres = render(pose(list[i] or list[1]))
        frames[#frames + 1] = { name = a[1] .. i, ms = a[3], layers = {
          { name = "corps", cv = toCv(corps) }, { name = "yeux", cv = toCv(yeux) }, { name = "ancres", cv = toCv(ancres) },
        } }
      end
      tags[#tags + 1] = { a[1], from, #frames, a[4] or "forward" }
    end
  end
  local name = want and "_bird_test.pxs" or "bird.pxs"
  px.writePxs(P.out .. "/" .. name, {
    w = W, h = H, scale = 4,
    comment = {
      "Wazo : oiseau principal (bird), 48x48, 72 frames, 19 tags (docs/GDD.md par. 6).",
      "GENERE par art/bird/bird.lua : ne pas retoucher ici (relancer le script ecrase ce fichier).",
      "Calques : corps, yeux, ancres (^ tete, * cou ; aucun pendant le sommeil).",
    },
    palette = "include ../_palette_wazo.pxs",
    frames = frames, tags = tags,
  })
  print("[ok] " .. name .. " : " .. #frames .. " frames, " .. #tags .. " tags")
end)
