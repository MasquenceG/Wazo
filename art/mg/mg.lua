-- Wazo : generateur de sprites de mini-jeux (art/mg/mg.<id>.pxs), 12x12.
-- Lance : & $ase lua art\mg\mg.lua --out art\mg [only=snowflake]
-- Retoucher CE script, pas les .pxs generes (le relancer les ecrase).
--   mg.snowflake : flocon a six branches (jeu des baies en hiver)
--   mg.pinecone  : pomme de pin a ecailles
local px = dofile("/app/lib/pixel.lua")

local W, H = 12, 12
local PAL = "include ../_palette_wazo.pxs\n"

local function mask() return {} end
local function mset(m, x, y, c) if x >= 0 and x < W and y >= 0 and y < H then m[y * W + x] = { c = c } end end

local function snowflake()
  local cv = px.canvas(W, H)
  local m = mask()
  local cx, cy = 5.5, 5.5
  for k = 0, 5 do
    local a = math.rad(90 + k * 60)
    local dx, dy = math.cos(a), -math.sin(a)
    for r = 0, 5, 0.5 do mset(m, math.floor(cx + r * dx), math.floor(cy + r * dy), "H") end
    -- little side branches two thirds of the way out
    for _, s in ipairs({ -1, 1 }) do
      local b = a + s * math.rad(60)
      local bx, by = cx + 3.2 * dx, cy + 3.2 * dy
      for r = 0.5, 1.6, 0.5 do mset(m, math.floor(bx + r * math.cos(b)), math.floor(by - r * math.sin(b)), "H") end
    end
  end
  -- icy core
  mset(m, 5, 5, "w"); mset(m, 6, 6, "w"); mset(m, 5, 6, "c"); mset(m, 6, 5, "c")
  px.drawPart(cv, m, "A")
  return cv
end

local function pinecone()
  local cv = px.canvas(W, H)
  local m = mask()
  -- egg-shaped body, wider at the top, tip at the bottom
  local rows = { [1] = { 4, 7 }, [2] = { 3, 8 }, [3] = { 2, 9 }, [4] = { 2, 9 }, [5] = { 2, 9 }, [6] = { 2, 9 }, [7] = { 3, 8 },
    [8] = { 3, 8 }, [9] = { 4, 7 }, [10] = { 5, 6 } }
  for y, r in pairs(rows) do
    for x = r[1], r[2] do
      -- scales: rows of 2 px, staggered by 2; each scale = lit tip (t), body (T), shadow under (d)
      local band = (y - 1) // 2
      local off = (band % 2) * 2
      local u = (x + off) % 4
      local top = (y - 1) % 2 == 0
      local c
      if top then c = (u == 0) and "d" or ((u == 1) and "t" or "T")
      else c = (u == 0) and "d" or ((u == 3) and "d" or "T") end
      -- light from the top left, shade on the right
      if x >= r[2] - 1 and c == "T" then c = "d" end
      if x <= r[1] and c == "t" then c = "+" end
      mset(m, x, y, c)
    end
  end
  px.drawPart(cv, m, "K")
  -- stalk
  cv:set(6, 0, "d"); cv:set(5, 0, "K"); cv:set(7, 0, "K")
  return cv
end

-- snowflake : essai non retenu (le contour bouche les branches a 12 px), garde pour plus tard.
local GEN = { pinecone = pinecone }

px.run(function()
  local out = app.params.out or "."
  local only = app.params.only
  for id, fn in pairs(GEN) do
    if not only or only == id then
      px.writePxs(out .. "/mg." .. id .. ".pxs", {
        w = W, h = H, scale = 10,
        comment = { "Wazo : mini-jeux, mg." .. id .. " 12x12.", "GENERE par art/mg/mg.lua : ne pas retoucher ici." },
        palette = PAL,
        frames = { { name = id, ms = 1000, layers = { { name = "main", cv = fn() } } } },
      })
      print("mg." .. id)
    end
  end
end)
