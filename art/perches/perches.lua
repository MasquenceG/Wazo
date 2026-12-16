-- Wazo : generateur des perchoirs (art/perches/perch.<id>.pxs), 64x32.
-- Lance : & $ase lua art\perches\perches.lua --out art\perches [only=branch]
-- Retoucher CE script, pas les .pxs (le relancer les ecrase).
--
-- perch.branch (origine (32,13)) : branche de pommier. Raccord avec le decor du
-- Verger (paintOrchard) : a x = 0..4 le corps occupe les lignes 12 a 19, contour
-- K lignes 11 et 20, ton clair (t) sur la ligne du haut, deux lignes sombres (d)
-- en bas, bois t / T / d. Elle s'affine vers la droite (feuilles, petite pomme).
local px = dofile("/app/lib/pixel.lua")

local W, H = 64, 32
local PAL = "include ../_palette_wazo.pxs\n"

local function key(x, y) return y * W + x end

-- mask helpers ---------------------------------------------------------------
local function newMask() return {} end
local function mset(m, x, y, c)
  if x >= 0 and x < W and y >= 0 and y < H then m[key(x, y)] = { c = c } end
end
local function minside(m, x, y) return x >= 0 and x < W and y >= 0 and y < H and m[key(x, y)] ~= nil end

--- Stamp a hand-drawn grid (rows of palette chars, '.' = nothing) on the canvas.
local function stamp(cv, x0, y0, rows, mirror)
  for j, row in ipairs(rows) do
    local n = #row
    for i = 1, n do
      local c = row:sub(mirror and (n - i + 1) or i, mirror and (n - i + 1) or i)
      if c ~= "." then cv:set(x0 + i - 1, y0 + j - 1, c) end
    end
  end
end

-- hand-drawn stamps ------------------------------------------------------------
local LEAF_R = {      -- pointing right
  "..ffff...",
  ".fvvvVff.",
  "fvVVVVVFf",
  ".fFFFFFf.",
  "..fffff..",
}
local LEAF_UR = {     -- pointing up-right
  "....fff",
  "..ffvvf",
  ".fvvvVf",
  "fvvVVFf",
  "fVVVFf.",
  "fVFFf..",
  ".fff...",
}
local LEAF_DL = {     -- hanging down-left
  "..fff..",
  ".fvvVf.",
  "fvvVFf.",
  "fvVFf..",
  "fVFf...",
  "fFf....",
  ".f.....",
}
local APPLE = {
  "...d...",
  ".KKdKK.",
  "K5H677K",
  "K56777K",
  "K66778K",
  ".K788K.",
  "..KKK..",
}

-- perch.branch -----------------------------------------------------------------
local function branch()
  local cv = px.canvas(W, H)
  -- top / bottom outline rows per column (body = rows top+1 .. bot-1)
  local TOP, BOT = {}, {}
  local function seg(x0, x1, t, b) for x = x0, x1 do TOP[x], BOT[x] = t, b end end
  seg(0, 11, 11, 20)
  seg(12, 17, 11, 19)
  seg(18, 23, 12, 19)
  seg(24, 29, 12, 18)
  seg(30, 37, 12, 17)
  seg(38, 43, 11, 16)
  seg(44, 48, 11, 15)
  seg(49, 53, 10, 14)
  seg(54, 57, 9, 12)
  seg(58, 61, 8, 10)
  -- a node: slight swelling under the branch
  BOT[20], BOT[21], BOT[22] = 20, 20, 20

  -- twig rising from the top of the branch towards the upper right
  local twig = newMask()
  local pts = { { 39, 10 }, { 40, 9 }, { 41, 8 }, { 42, 7 }, { 42, 6 }, { 43, 5 }, { 44, 4 }, { 45, 3 } }
  for _, p in ipairs(pts) do mset(twig, p[1], p[2], "t"); mset(twig, p[1] + 1, p[2], "T") end
  px.drawPart(cv, twig, "K")

  -- apple hanging under the branch (drawn before the branch: the branch covers the stem top)
  stamp(cv, 44, 16, APPLE)
  cv:set(47, 15, "d")
  cv:set(48, 16, "v"); cv:set(49, 16, "V"); cv:set(48, 15, "f"); cv:set(49, 15, "f"); cv:set(50, 16, "f"); cv:set(49, 17, "f")

  -- branch body
  local body = newMask()
  for x = 0, 61 do
    local t, b = TOP[x], BOT[x]
    local n = b - t - 1
    for y = t + 1, b - 1 do
      local c = "T"
      if y == t + 1 then c = "t"
      elseif y == b - 1 or (n >= 5 and y == b - 2) then c = "d" end
      mset(body, x, y, c)
    end
  end
  px.drawPart(cv, body, "K")

  -- bark: dark grooves along the grain (relative to the top), light streaks, a knot
  local function dash(x0, x1, dy, c)
    for x = x0, x1 do
      local y = TOP[x] + dy
      if y < BOT[x] - 1 then cv:set(x, y, c) end
    end
  end
  dash(6, 9, 4, "d"); dash(13, 17, 3, "d"); dash(10, 12, 6, "d"); dash(26, 29, 3, "d"); dash(33, 35, 2, "d")
  dash(44, 46, 2, "d"); dash(15, 16, 5, "d")
  dash(8, 10, 2, "t"); dash(23, 25, 2, "t"); dash(35, 36, 2, "t"); dash(50, 51, 1, "T")
  -- knot on the node (x 20-22)
  cv:set(20, 16, "d"); cv:set(21, 16, "d"); cv:set(19, 17, "d"); cv:set(22, 17, "d"); cv:set(20, 18, "d"); cv:set(21, 18, "d")
  cv:set(20, 17, "T"); cv:set(21, 17, "t")

  -- leaves: twig end, tip cluster, two hanging under the branch
  stamp(cv, 44, 0, LEAF_UR)
  stamp(cv, 48, 2, LEAF_R)
  stamp(cv, 55, 1, LEAF_UR)
  stamp(cv, 55, 7, LEAF_R)
  stamp(cv, 6, 19, LEAF_DL)
  stamp(cv, 27, 16, LEAF_DL, true)
  return cv
end
local GEN = { branch = branch }

px.run(function()
  local out = app.params.out or "."
  local only = app.params.only
  for id, fn in pairs(GEN) do
    if not only or only == id then
      local cv = fn()
      px.writePxs(out .. "/perch." .. id .. ".pxs", {
        w = W, h = H, scale = 8,
        comment = { "Wazo : perchoir perch." .. id .. ", 64x32.", "GENERE par art/perches/perches.lua : ne pas retoucher ici." },
        palette = PAL,
        frames = { { name = id, ms = 1000, layers = { { name = "main", cv = cv } } } },
      })
      print("perch." .. id)
    end
  end
end)
