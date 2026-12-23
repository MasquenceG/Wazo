-- ===========================================================================
-- Wazo : base commune des visiteurs (cadre 24x24, profil vers la droite,
-- pieds sur (12, 22)). Charge par art/visitors/visitors.lua.
--
-- Un visiteur = une espece (art/visitors/species/<id>.lua) qui decrit :
--   geo    : volumes (corps, tete, queue, aile repliee, pattes, oeil, bec) ;
--   ramps  : matieres = { contour, sombre, moyen, clair [, reflet] } en hex ;
--   mat    : function(part, x, y, G) -> nom de matiere du pixel (marques de
--            terrain), part = head | body | wing | tail | far | open ;
--   post   : function(P, G, pose) retouches au pixel pres (facultatif) ;
--   poses  : surcharge facultative des 6 poses (idle x2, hop x2, fly x2).
--
-- Rendu d'une frame, de l'arriere vers l'avant :
--   aile lointaine (vol), queue, masse tete + corps (union lisse de deux
--   ellipses), aile proche (repliee ou ouverte). Chaque pixel recoit une
--   matiere (via S.mat) et un eclairement (champ de distance, lumiere unique
--   en haut a gauche) quantifie en 3 ou 4 tons ; trait sombre la ou l'aile
--   recouvre le corps ; contour 1 px COLORE (teinte « contour » de la matiere
--   voisine) ; puis bec, pattes, oeil et retouches, poses par-dessus.
-- ===========================================================================
local B = {}
local W, H = 24, 24
B.W, B.H = W, H
local PI = math.pi
local floor, max, min, sqrt, abs, cos, sin = math.floor, math.max, math.min, math.sqrt, math.abs, math.cos, math.sin
local N4 = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }
local rad = function(d) return d * PI / 180 end
B.rad = rad

local LX, LY, LZ = -0.5, -0.75, 0.75
do local n = sqrt(LX * LX + LY * LY + LZ * LZ); LX, LY, LZ = LX / n, LY / n, LZ / n end

local function clamp(v, a, b) return v < a and a or (v > b and b or v) end
B.clamp = clamp

-- ------------------------------------------------------------ champs
function B.sdEllipse(x, y, cx, cy, rx, ry, rot)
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
local sdEllipse = B.sdEllipse

function B.sdCapsule(x, y, ax, ay, bx, by, ra, rb)
  local pax, pay = x - ax, y - ay
  local bax, bay = bx - ax, by - ay
  local h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1)
  local dx, dy = pax - bax * h, pay - bay * h
  return sqrt(dx * dx + dy * dy) - (ra + (rb - ra) * h)
end
local sdCapsule = B.sdCapsule

-- bande effilee a bout carre : de (ax, ay) vers (bx, by), demi-largeurs w0 -> w1
function B.sdTaper(x, y, ax, ay, bx, by, w0, w1)
  local dx, dy = bx - ax, by - ay
  local len = sqrt(dx * dx + dy * dy)
  local ux, uy = dx / len, dy / len
  local px_, py_ = x - ax, y - ay
  local u = px_ * ux + py_ * uy
  local v = -px_ * uy + py_ * ux
  local w = w0 + (w1 - w0) * clamp(u / len, 0, 1)
  return max(-u, u - len, abs(v) - w), u, v, len
end

function B.smin(a, b, k)
  local h = max(k - abs(a - b), 0) / k
  return min(a, b) - h * h * k * 0.25
end
local smin = B.smin

-- eclairement d'un champ f (volume arrondi de rayon de courbure R)
function B.light(f, x, y, R)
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
local light = B.light

-- tests pratiques pour les marques
function B.E(u, v, cu, cv, ru, rv) return ((u - cu) / ru) ^ 2 + ((v - cv) / rv) ^ 2 <= 1 end

-- ------------------------------------------------------------ poses
-- oy : decalage vertical de tout l'oiseau ; hdx/hdy : tete ; tail : queue
-- (degres, + = releve) ; wing : fold | lift | up | down ; legs : stand |
-- crouch | dangle | tuck | trail (tendues derriere) ; blink : oeil ferme.
B.POSES = {
  { tag = "idle", ms = 400 },
  { tag = "idle", ms = 400, hdy = 1, tail = 6 },
  { tag = "hop", ms = 100, oy = 1, hdy = 1, tail = 8, legs = "crouch" },
  { tag = "hop", ms = 100, oy = -3, tail = -6, wing = "lift", legs = "dangle" },
  { tag = "fly", ms = 90, oy = -4, tail = -4, wing = "up", legs = "tuck" },
  { tag = "fly", ms = 90, oy = -3, tail = 2, wing = "down", legs = "tuck" },
}
-- grands oiseaux : vol plus bas dans le cadre, l'aile levee garde sa pointe
-- (a employer avec geo.openUp ~ 130)
B.POSES_WIDE = {
  B.POSES[1], B.POSES[2], B.POSES[3], B.POSES[4],
  { tag = "fly", ms = 90, oy = -1, tail = -4, wing = "up", legs = "tuck" },
  { tag = "fly", ms = 90, oy = -2, tail = 2, wing = "down", legs = "tuck" },
}
B.TAGS = { { "idle", 1, 2, "pingpong" }, { "hop", 3, 4, "forward" }, { "fly", 5, 6, "forward" } }

-- ------------------------------------------------------------ geometrie
-- S.geo :
--   body = { cx, cy, rx, ry, angle_deg }        (angle < 0 : avant releve)
--   head = { cx, cy, rx [, ry] }
--   neck = k de l'union lisse (defaut 3)
--   tail = { rootDx, rootDy, incl_deg, len, w0, w1 [, fork] } (depuis le centre du
--          corps ; incl 0 = horizontale vers la gauche, + = relevee)
--   wing = { dx, dy, rx, ry, angle_deg, tipDx, tipDy, tipR } (aile repliee)
--   open = { shDx, shDy, len, w } (aile ouverte : epaule, longueur, largeur)
function B.geometry(S, pose)
  local g = pose.geo or S.geo -- pose.geo : volumes propres a une pose (heron en vol)
  local oy = pose.oy or 0
  local G = { S = S, pose = pose }
  G.bx, G.by = g.body[1] + (pose.bdx or 0), g.body[2] + oy
  G.brx, G.bry, G.ba = g.body[3], g.body[4], rad(pose.ba or g.body[5] or 0)
  -- pose.ba (inclinaison du corps) : les attaches (queue, aile) tournent avec
  local dA = G.ba - rad(g.body[5] or 0)
  local cd, sd = cos(dA), sin(dA)
  local function rot(dx, dy) return dx * cd - dy * sd, dx * sd + dy * cd end
  G.hx = g.head[1] + (pose.hdx or 0) + (pose.bdx or 0)
  G.hy = g.head[2] + oy + (pose.hdy or 0)
  G.hrx, G.hry = g.head[3], g.head[4] or g.head[3]
  G.neck = g.neck or 3
  local t = g.tail
  local trx, try_ = rot(t[1], t[2])
  G.tax, G.tay = G.bx + trx, G.by + try_
  -- inclinaison de la queue (degres) : 0 = horizontale vers la gauche,
  -- + = relevee, - = abaissee
  local ti = rad(t[3] + (pose.tail or 0) * (g.tailFlex or 1))
  G.ttx, G.tty = G.tax - cos(ti) * t[4], G.tay - sin(ti) * t[4]
  G.tw0, G.tw1, G.tfork = t[5], t[6], t[7]
  local wg = g.wing
  local lift = (pose.wing == "lift") and 1 or 0
  local wdx, wdy = rot(wg[1], wg[2])
  local tdx, tdy = rot(wg[6], wg[7])
  G.wx, G.wy = G.bx + wdx, G.by + wdy - lift
  G.wrx, G.wry, G.wa = wg[3], wg[4], rad(wg[5] + lift * 8) + dA
  G.wtx, G.wty, G.wtr = G.bx + tdx, G.by + tdy - lift * 2, wg[8] or 1.1
  local cb, sb = cos(G.ba), sin(G.ba)
  function G.hl(x, y) return x - G.hx, y - G.hy end
  function G.bl(x, y)
    local dx, dy = x - G.bx, y - G.by
    return dx * cb + dy * sb, -dx * sb + dy * cb
  end
  local cw, sw = cos(G.wa), sin(G.wa)
  function G.wl(x, y)
    local dx, dy = x - G.wx, y - G.wy
    return dx * cw + dy * sw, -dx * sw + dy * cw
  end
  -- repere de la queue : u de la racine vers la pointe, v > 0 = cote du dessous
  function G.tl(x, y)
    local _, u, v = B.sdTaper(x, y, G.tax, G.tay, G.ttx, G.tty, G.tw0, G.tw1)
    return u, -v
  end
  G.fHead = function(x, y) return sdEllipse(x, y, G.hx, G.hy, G.hrx, G.hry) end
  G.fBody = function(x, y) return sdEllipse(x, y, G.bx, G.by, G.brx, G.bry, G.ba) end
  G.fMass = function(x, y) return smin(G.fHead(x, y), G.fBody(x, y), G.neck) end
  -- long cou (heron, aigrette, cormoran) : chaine de capsules
  -- g.neckPts = { { x, y, r, w }, ... } en pixels du cadre ; w = part du
  -- mouvement de tete suivie par le point (0 epaule -> 1 nuque)
  if g.neckPts then
    local np = {}
    for k, p in ipairs(g.neckPts) do
      local w = p[4] or 0
      np[k] = { p[1] + (pose.bdx or 0) + w * (pose.hdx or 0), p[2] + oy + w * (pose.hdy or 0), p[3] }
    end
    G.fNeck = function(x, y)
      local d = 1e9
      for k = 1, #np - 1 do
        d = min(d, sdCapsule(x, y, np[k][1], np[k][2], np[k + 1][1], np[k + 1][2], np[k][3], np[k + 1][3]))
      end
      return d
    end
    G.fMass = function(x, y)
      return smin(smin(G.fNeck(x, y), G.fBody(x, y), G.neck), G.fHead(x, y), 1)
    end
  end
  G.fTail = function(x, y)
    local d, u, v, len = B.sdTaper(x, y, G.tax, G.tay, G.ttx, G.tty, G.tw0, G.tw1)
    if G.tfork then
      -- encoche en V au bout de la queue
      local depth = G.tfork
      local k = u - (len - depth)
      if k > 0 and abs(v) < (k / depth) * G.tw1 * 0.9 then d = max(d, 0.1) end
    end
    return d
  end
  G.fWing = function(x, y)
    return smin(sdEllipse(x, y, G.wx, G.wy, G.wrx, G.wry, G.wa), sdCapsule(x, y, G.wx, G.wy + 0.5, G.wtx, G.wty, G.wry * 0.75, G.wtr), 1.5)
  end
  -- aile ouverte : epaule -> pointe ; up = levee vers le haut-arriere, down = abaissee
  local op = g.open or { 1, -2, 9, 2.6 }
  local sdx, sdy = rot(op[1], op[2])
  G.shx, G.shy = G.bx + sdx, G.by + sdy
  G.olen, G.ow = op[3], op[4]
  function G.openField(kind, dx, dy)
    local a = (kind == "up") and rad(g.openUp or 112) or rad(g.openDown or 212)
    local len = G.olen * ((kind == "down") and (g.openDownK or 0.9) or 1)
    local sx, sy = G.shx + (dx or 0), G.shy + (dy or 0)
    local ex, ey = sx + cos(a) * len * 0.45, sy - sin(a) * len * 0.45
    local tx, ty = sx + cos(a) * len, sy - sin(a) * len
    local ax, ay = cos(a), -sin(a)
    -- normale vers l'avant (x croissant) : p > 0 = bord d'attaque
    local nx, ny = -ay, ax
    if nx < 0 then nx, ny = -nx, -ny end
    local info = { sx = sx, sy = sy, tx = tx, ty = ty, ax = ax, ay = ay, nx = nx, ny = ny, len = len }
    local w = G.ow
    return function(x, y)
      local arm = sdCapsule(x, y, sx, sy, ex, ey, w, w * 0.95)
      local hand = sdCapsule(x, y, ex, ey, tx, ty, w * 0.9, w * 0.45)
      local d = smin(arm, hand, 1.2)
      -- remiges : encoches sur le bord de fuite, vers la pointe
      local rx, ry = x - sx, y - sy
      local al = (rx * ax + ry * ay) / len
      local p = rx * nx + ry * ny
      if al > 0.5 and p < -w * 0.35 then
        local k = (al * len) % 2
        if k < 0.75 then d = max(d, 0.05) end
      end
      return d
    end, info
  end
  -- repere de l'aile ouverte courante : a (0 epaule -> 1 pointe), p (> 0 bord d'attaque)
  function G.ol(x, y)
    local o = G.oinfo
    if not o then return 0, 0 end
    local rx, ry = x - o.sx, y - o.sy
    return (rx * o.ax + ry * o.ay) / o.len, rx * o.nx + ry * o.ny
  end
  -- zones de l'aile repliee : cov (couvertures, avant-haut), bar (pointes des
  -- grandes couvertures, 1 px), flight (remiges), tip (pointe des primaires)
  function G.wz(x, y)
    local u, v = G.wl(x, y)
    local q = (u / G.wrx) ^ 2 + (v / G.wry) ^ 2
    if q > 1 then return "tip", u, v end
    local b0 = (g.barV or 0.1) * G.wry
    if v < b0 and u > -0.35 * G.wrx then return "cov", u, v end
    if v >= b0 and v < b0 + 1 and u > -0.6 * G.wrx then return "bar", u, v end
    return "flight", u, v
  end
  return G
end

-- ------------------------------------------------------------ composition
local Comp = {}
Comp.__index = Comp
local function newComp() return setmetatable({ mat = {}, v = {}, ord = {}, grp = {}, line = {}, tone = {}, fixed = {}, n = 0 }, Comp) end
function Comp:filled(x, y) if x >= 0 and y >= 0 and x < W and y < H then return self.mat[y * W + x] ~= nil end end

-- pose une piece : f champ (< 0 dedans), R rayon d'eclairage, dl decalage de lumiere
function Comp:part(S, G, part, f, R, defMat, o)
  o = o or {}
  self.n = self.n + 1
  local id = self.n
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      local fx, fy = x + 0.5, y + 0.5
      if f(fx, fy) < 0 and (not o.clip or o.clip(fx, fy)) then
        local i = y * W + x
        local p = part
        local v = light(f, fx, fy, R)
        if o.head and o.head(fx, fy) < 0 then
          p = "head"
          v = max(v, light(o.head, fx, fy, o.headR or 2.6) - 0.04)
        end
        local m = S.mat and S.mat(p, fx, fy, G) or nil
        m = m or B.defaultMat(S, p, fx, fy, G)
        self.mat[i] = m or (p == "head" and (S.ramps.head and "head" or defMat)) or defMat
        self.v[i] = v + (o.dl or 0)
        self.ord[i] = id
        self.grp[i] = o.grp or part
        self.line[i] = o.line
        self.tone[i] = nil
      end
    end
  end
  return id
end

-- matiere par defaut des ailes : couvertures « wing », barre « wingbar »,
-- remiges et pointe « flight » (si l'espece definit ces rampes)
function B.defaultMat(S, part, x, y, G)
  local R = S.ramps
  if part == "wing" then
    local z = G.wz(x, y)
    if z == "bar" and R.wingbar then return "wingbar" end
    if (z == "flight" or z == "tip") and R.flight then return "flight" end
    if z == "tip" and R.tip then return "tip" end
    return nil
  elseif part == "open" or part == "far" then
    local a, p = G.ol(x, y)
    if R.flight and (p < 0.2 * G.ow or a > 0.62) then return "flight" end
    return nil
  end
  return nil
end

-- ------------------------------------------------------------ rendu d'une frame
local function toneOf(v, T, n)
  if n >= 5 and v > T[3] then return 5 end
  if v > T[2] then return min(4, n) end
  if v > T[1] then return min(3, n) end
  return 2
end

function B.render(S, pose)
  local G = B.geometry(S, pose)
  local C = newComp()
  local R = S.ramps
  local wingKind = pose.wing or "fold"

  -- clip : pixels gardes (le grebe est coupe par la ligne d'eau)
  local clip = S.clip and S.clip(G, pose) or nil
  if S.build then
    -- espece a volumes propres (chouette de face)
    S.build(C, G, pose)
  else
    -- 1. aile lointaine (vol), un peu decalee vers l'arriere-haut, plus sombre
    if wingKind == "up" then
      local ff, fi = G.openField(wingKind, -2.5, -0.5)
      G.oinfo = fi
      C:part(S, G, "far", ff, 2, R.far and "far" or "wing", { dl = -0.45, grp = "far", clip = clip })
    end
    -- 2. queue
    C:part(S, G, "tail", G.fTail, S.geo.tailR or 1.6, "tail", { dl = S.geo.tailDl or -0.1, grp = "tail", clip = clip })
    -- 3. masse tete + corps
    C:part(S, G, "body", G.fMass, S.geo.bodyR or 3.2, "back", { head = G.fHead, headR = S.geo.headR or 2.6, grp = "mass", clip = clip })
    -- 4. aile proche
    if wingKind == "up" or wingKind == "down" then
      local fo, wingInfo = G.openField(wingKind, 0, 0)
      G.oinfo = wingInfo
      C:part(S, G, "open", fo, 2.0, "wing", { grp = "wing", line = true, clip = clip })
    else
      C:part(S, G, "wing", G.fWing, S.geo.wingR or 2.2, "wing", { grp = "wing", line = true, dl = S.geo.wingDl or 0, clip = clip })
    end
  end
  if S.extra then S.extra(C, G, pose) end

  -- tons
  local T = S.tones or { 0.02, 0.42, 0.80 }
  for i, m in pairs(C.mat) do
    local ramp = R[m] or error("matiere inconnue '" .. tostring(m) .. "' (" .. S.id .. ")", 0)
    C.tone[i] = toneOf(C.v[i], T, #ramp)
  end
  -- trait sombre : la piece de devant, la ou elle recouvre une piece de derriere
  -- (sauf vers le haut : le dessus de l'aile se lit par la couleur)
  local set = {}
  for i in pairs(C.mat) do
    if C.line[i] then
      local x, y = i % W, i // W
      for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 } }) do
        local nx, ny = x + d[1], y + d[2]
        if nx >= 0 and ny >= 0 and nx < W and ny < H then
          local j = ny * W + nx
          if C.mat[j] and C.ord[j] < C.ord[i] and C.grp[j] ~= C.grp[i] then set[i] = true; break end
        end
      end
    end
  end
  for i in pairs(set) do C.tone[i] = 2 end
  -- nettoyage : pixel isole dans sa matiere (aucun voisin du meme ton) -> ton majoritaire
  local fix = {}
  for i, m in pairs(C.mat) do
    if not set[i] then
      local x, y = i % W, i // W
      local same, cnt, nb = 0, {}, 0
      for _, d in ipairs(N4) do
        local nx, ny = x + d[1], y + d[2]
        if nx >= 0 and ny >= 0 and nx < W and ny < H then
          local j = ny * W + nx
          if C.mat[j] == m then
            nb = nb + 1
            if C.tone[j] == C.tone[i] then same = same + 1 else cnt[C.tone[j]] = (cnt[C.tone[j]] or 0) + 1 end
          end
        end
      end
      if same == 0 and nb >= 2 then
        local best, bn = nil, 1
        for t, n in pairs(cnt) do if n > bn then best, bn = t, n end end
        if best then fix[i] = best end
      end
    end
  end
  for i, t in pairs(fix) do C.tone[i] = t end
  if S.toneFix then S.toneFix(C, G, pose) end

  -- contour colore : teinte « contour » de la matiere voisine la plus sombre
  local out = {}
  local function lum(hex)
    local r, g, b = tonumber(hex:sub(2, 3), 16), tonumber(hex:sub(4, 5), 16), tonumber(hex:sub(6, 7), 16)
    return r * 0.3 + g * 0.59 + b * 0.11
  end
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      local i = y * W + x
      if not C.mat[i] then
        local best, bl = nil, 1e9
        for _, d in ipairs(N4) do
          local nx, ny = x + d[1], y + d[2]
          if nx >= 0 and ny >= 0 and nx < W and ny < H then
            local m = C.mat[ny * W + nx]
            if m then
              local hex = R[m][1]
              local l = lum(hex)
              if l < bl then best, bl = hex, l end
            end
          end
        end
        if best then out[i] = best end
      end
    end
  end

  -- pixels finaux (hex)
  local px_ = {}
  for i, m in pairs(C.mat) do px_[i] = R[m][C.tone[i]] end
  for i, hex in pairs(out) do px_[i] = hex end

  local P = { G = G, S = S, pose = pose, px = px_, C = C }
  function P.set(x, y, hex)
    x, y = floor(x), floor(y)
    if x >= 0 and y >= 0 and x < W and y < H then px_[y * W + x] = hex end
  end
  function P.get(x, y)
    x, y = floor(x), floor(y)
    if x >= 0 and y >= 0 and x < W and y < H then return px_[y * W + x] end
  end
  function P.body(x, y) x, y = floor(x), floor(y); return C:filled(x, y) end
  function P.matAt(x, y) x, y = floor(x), floor(y); if x >= 0 and y >= 0 and x < W and y < H then return C.mat[y * W + x] end end
  -- tampon : rows de caracteres, map caractere -> hex (ou nom de matiere.ton)
  function P.stamp(x0, y0, rows, map, onlyOver)
    for j, row in ipairs(rows) do
      for k = 1, #row do
        local ch = row:sub(k, k)
        if ch ~= "." then
          local hex = map[ch]
          if hex then
            local x, y = floor(x0) + k - 1, floor(y0) + j - 1
            if not onlyOver or P.get(x, y) then P.set(x, y, hex) end
          end
        end
      end
    end
  end
  function P.ramp(m, t) return R[m][t] end
  -- premiere ligne remplie de la colonne x (dessus de la silhouette, contour exclu)
  function P.top(x)
    x = floor(x)
    for y = 0, H - 1 do if C:filled(x, y) then return y end end
    return nil
  end

  B.drawBeak(P)
  B.drawLegs(P)
  B.drawEye(P)
  if S.post then S.post(P, G, pose) end
  return px_
end

-- ------------------------------------------------------------ bec, pattes, oeil
-- S.beak = { rows = {...}, dy = 0, dx = 0, map = { a = hex, ... } } : coin haut
-- gauche du tampon colle au bord avant de la tete, sur la ligne floor(hy) + dy.
function B.drawBeak(P)
  local S, G = P.S, P.G
  local b = S.beak
  if not b then return end
  local row = floor(G.hy) + (b.edgeDy or 0)
  local edge = 0
  for x = W - 1, 0, -1 do if P.C:filled(x, row) then edge = x; break end end
  P.stamp(edge + 1 + (b.dx or 0), floor(G.hy) + (b.dy or 0), b.rows, b.map)
end

local function lowestBody(P, x)
  for y = H - 1, 0, -1 do if P.C:filled(x, y) then return y end end
  return nil
end

-- S.legs = { xs = { dx1, dx2 } (depuis floor(bx)), c = { patte, doigts } , len = 2 }
function B.drawLegs(P)
  local S, G, pose = P.S, P.G, P.pose
  local L = S.legs
  if not L then return end
  local kind = pose.legs or "stand"
  local leg, toe = L.c[1], L.c[2] or L.c[1]
  for k, dx in ipairs(L.xs) do
    local x = floor(G.bx) + dx
    local yb = lowestBody(P, x) or floor(G.by + G.bry)
    if kind == "stand" or kind == "crouch" then
      local foot = L.foot or 22
      for y = yb + 1, foot - 1 do P.set(x, y, leg) end
      P.set(x, foot, toe)
      for d = 1, (L.toes or 1) do P.set(x + d, foot, toe) end
      if L.backToe then P.set(x - 1, foot, toe) end
      if L.garter and yb + 1 <= foot - 2 then P.set(x, yb + 1, L.garter) end
    elseif kind == "dangle" then
      P.set(x - 1, yb + 1, leg); P.set(x - 1, yb + 2, leg); P.set(x - 1, yb + 3, toe); P.set(x, yb + 3, toe)
    elseif kind == "trail" then
      -- echassier en vol : pattes tendues derriere la queue
      if k == 1 then
        local y = floor(G.tty + 0.6)
        local x0 = floor(G.ttx) + 1
        for q = 0, W - 1 do if P.C:filled(q, y) then x0 = q; break end end
        local n = L.trail or 4
        for q = 1, n do P.set(x0 - q, y, (q > n - 2) and toe or leg) end
      end
    elseif kind == "tuck" then
      P.set(x - 1, yb + 1, leg); P.set(x - 2, yb + 1, toe)
    end
  end
end

-- S.eye = { dx, dy, rows = { "HE", "EE" }, map = { H = hex, E = hex, r = hex } }
B.EYE2 = { "HE", "EE" }
function B.drawEye(P)
  local S, G, pose = P.S, P.G, P.pose
  local e = S.eye
  if not e then return end
  local ex, ey = floor(G.hx + e.dx), floor(G.hy + e.dy)
  if e.ring then P.stamp(ex + (e.ringDx or -1), ey + (e.ringDy or -1), e.ring, e.map, true) end
  P.stamp(ex, ey, pose.blink and (e.blink or { "..", "EE" }) or (e.rows or B.EYE2), e.map)
end

return B
