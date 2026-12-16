-- Wazo : generateur des props (art/props/prop.<id>.pxs).
-- Lance : & $ase lua art\props\props.lua --out art\props [only=nest]
-- Retoucher CE script, pas les .pxs (le relancer les ecrase).
--   prop.nest  32x24, origine (16,21) : empty 1, full 2 (brillance)
--   prop.bath  40x24, origine (20,21) : idle 2 (l'eau ondule)
local px = dofile("/app/lib/pixel.lua")

local PAL = "include ../_palette_wazo.pxs\n"

-- helpers -------------------------------------------------------------------------
local function Mask(w, h) return { w = w, h = h, p = {} } end
local function mset(m, x, y, c) if x >= 0 and x < m.w and y >= 0 and y < m.h then m.p[y * m.w + x] = { c = c } end end
local function mget(m, x, y) local v = m.p[y * m.w + x]; return v and v.c end
--- Draws a mask on the canvas with a 1-px outline (px.drawPart).
local function put(cv, m, outline) px.drawPart(cv, m.p, outline or "K") end
--- Cycles `pat` along x (phase = offset).
local function cyc(pat, x, phase) local i = (x + (phase or 0)) % #pat + 1; return pat:sub(i, i) end
local function ell(x, y, cx, cy, rx, ry) local dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1 end
local function stamp(cv, x0, y0, rows)
  for j, row in ipairs(rows) do
    for i = 1, #row do
      local c = row:sub(i, i)
      if c ~= "." then cv:set(x0 + i - 1, y0 + j - 1, c) end
    end
  end
end
local function copy(cv)
  local c = px.canvas(cv.w, cv.h)
  for k, v in pairs(cv.p) do c.p[k] = v end
  return c
end
--- Small deterministic RNG (same sprite on every run).
local function rng(seed)
  local s = seed
  return function(a, b) s = (s * 1103515245 + 12345) % 2147483648; return a + (s // 65536) % (b - a + 1) end
end
local function clamp(v, a, b) return math.max(a, math.min(b, v)) end

-- prop.nest -----------------------------------------------------------------------
local function nest()
  local W, H = 32, 24
  local cx = 16
  local R = { cy = 10.5, rx = 14.6, ry = 4.6 }   -- top of the rim (torus seen from above)
  local HO = { cy = 10.3, rx = 10.0, ry = 2.5 }  -- hollow
  local B = { cy = 10.5, rx = 14.6, ry = 11.5 }  -- bowl under the rim
  local function inRim(x, y) return ell(x, y, cx, R.cy, R.rx, R.ry) end
  local function inHollow(x, y) return ell(x, y, cx, HO.cy, HO.rx, HO.ry) end
  local function inBody(x, y) return y + 0.5 >= B.cy and ell(x, y, cx, B.cy, B.rx, B.ry) end
  local BODY = { "+", "y", "~", "T", "d" }
  local rand = rng(7)
  local m = Mask(W, H)
  local kind = {}
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      local u = (x + 0.5 - cx) / R.rx
      if inHollow(x, y) then
        kind[y * W + x] = "h"
        mset(m, x, y, (y + 0.5 < HO.cy - 0.7) and "T" or "d")
      elseif inRim(x, y) then
        kind[y * W + x] = "r"
        local l = 1.6 - math.max(0, u) * 1.4 + ((y + 0.5 < R.cy) and 0.3 or 0)
        mset(m, x, y, BODY[clamp(math.floor(3 - l + 0.5), 1, 3)])
      elseif inBody(x, y) then
        kind[y * W + x] = "b"
        local v = (y + 0.5 - B.cy) / B.ry
        local l = 2.0 + v * 2.2 + math.max(0, u) * 1.2 - math.max(0, -u - 0.5) * 0.8
        mset(m, x, y, BODY[clamp(math.floor(l + 0.5), 2, 5)])
      end
    end
  end
  local function shift(c, d)
    for i, b in ipairs(BODY) do if b == c then return BODY[clamp(i + d, 1, #BODY)] end end
    return c
  end
  local function strand(pts, k)
    for _, p in ipairs(pts) do
      local x, y = p[1], p[2]
      local c = mget(m, x, y)
      if c and kind[y * W + x] == k then
        mset(m, x, y, shift(c, -1))
        local c2 = mget(m, x, y + 1)
        if c2 and kind[(y + 1) * W + x] == k then mset(m, x, y + 1, shift(c2, 1)) end
      end
    end
  end
  -- body: twigs wrapping around the bowl (arcs that follow its curve)
  for n = 1, 26 do
    local k = rand(20, 92) / 100
    local x0, len = rand(2, 27), rand(3, 7)
    local pts = {}
    for x = x0, x0 + len - 1 do
      local u = (x + 0.5 - cx) / B.rx
      if math.abs(u) < 1 then pts[#pts + 1] = { x, math.floor(B.cy + k * B.ry * math.sqrt(1 - u * u)) } end
    end
    strand(pts, "b")
  end
  -- body: a few crossing straws
  for n = 1, 7 do
    local x0, y0 = rand(5, 25), rand(14, 18)
    local d = (n % 2 == 0) and 1 or -1
    strand({ { x0, y0 }, { x0 + d, y0 + 1 }, { x0 + 2 * d, y0 + 2 } }, "b")
  end
  -- rim: strands running around the torus
  for n = 1, 22 do
    local k = rand(78, 100) / 100
    local t0, len = rand(0, 359), rand(25, 60)
    local pts, last = {}, nil
    for a = t0, t0 + len, 4 do
      local r = math.rad(a)
      local x = math.floor(cx + k * R.rx * math.cos(r))
      local y = math.floor(R.cy + k * R.ry * math.sin(r))
      local key = y * W + x
      if key ~= last then pts[#pts + 1] = { x, y }; last = key end
    end
    strand(pts, "r")
  end
  -- hollow: lit back wall with a few straws, contact shadow at the front
  for x = 0, W - 1 do
    for y = 0, H - 1 do
      if kind[y * W + x] == "h" and kind[(y + 1) * W + x] ~= "h" and math.abs(x + 0.5 - cx) < 6 then mset(m, x, y, "K") end
    end
  end
  for _, p in ipairs({ { 9, 9 }, { 10, 9 }, { 15, 8 }, { 16, 8 }, { 21, 9 }, { 22, 9 } }) do
    if kind[p[2] * W + p[1]] == "h" then mset(m, p[1], p[2], "~") end
  end
  local base = px.canvas(W, H)
  put(base, m, "K")
  -- twig ends sticking out of the nest
  for _, p in ipairs({ { 0, 9, "T" }, { 1, 10, "T" }, { 1, 9, "d" }, { 30, 7, "T" }, { 31, 6, "T" }, { 30, 6, "d" },
    { 29, 18, "T" }, { 30, 19, "d" }, { 3, 18, "d" }, { 2, 19, "T" }, { 18, 22, "T" }, { 19, 23, "d" } }) do
    if not base:get(p[1], p[2]) then base:set(p[1], p[2], p[3]) end
  end

  -- full: a soft lining of down in the hollow, today's find glinting, a sparkle that moves
  local full = copy(base)
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      if kind[y * W + x] == "h" and y + 0.5 >= HO.cy - 0.7 then
        full:set(x, y, ((x * 3 + y * 5) % 7 == 0) and "s" or (((x + y) % 5 == 0) and "+" or "W"))
      end
    end
  end
  stamp(full, 13, 6, {
    "..KKK..",
    ".K9H9K.",
    "K9YYY0K",
    "KY00U0K",
    ".KKKKK.",
  })
  local f1, f2 = copy(full), copy(full)
  local SPARK = { ".9.", "9H9", ".9." }
  stamp(f1, 12, 4, SPARK); f1:set(23, 5, "9")
  stamp(f2, 19, 3, SPARK); f2:set(9, 5, "H"); f2:set(26, 6, "9")
  return {
    frames = {
      { name = "empty", ms = 1000, layers = { { name = "main", cv = base } } },
      { name = "full1", ms = 300, layers = { { name = "main", cv = f1 } } },
      { name = "full2", ms = 300, layers = { { name = "main", cv = f2 } } },
    },
    tags = { { "empty", 1, 1 }, { "full", 2, 3 } },
    w = W, h = H,
  }
end
-- prop.bath -----------------------------------------------------------------------
local function bath()
  local W, H = 40, 24
  local cx = 20
  local cv = px.canvas(W, H)
  -- foot and pedestal (drawn first: the basin covers the top of the pedestal)
  local ped = Mask(W, H)
  local PROFILE = { [13] = { 15, 24 }, [14] = { 15, 24 }, [15] = { 16, 23 }, [16] = { 16, 23 }, [17] = { 16, 23 }, [18] = { 15, 24 },
    [19] = { 12, 27 }, [20] = { 11, 28 }, [21] = { 11, 28 } }
  for y = 13, 21 do
    local x0, x1 = PROFILE[y][1], PROFILE[y][2]
    for x = x0, x1 do
      local r = (x - x0) / (x1 - x0)
      local c = (r < 0.15) and "s" or ((r < 0.6) and "S" or ((r < 0.88) and "-" or "="))
      if y == 19 then c = (r < 0.5) and "W" or ((r < 0.85) and "s" or "S") end
      if y == 18 and r < 0.4 then c = "s" end
      if y == 21 then c = (r < 0.7) and "-" or "=" end
      mset(ped, x, y, c)
    end
  end
  put(cv, ped, "K")
  -- basin: rim (top ring, superellipse: rounded ends), water inside, lip, underside tapering to the pedestal
  local function sell(x, y, ecx, ecy, rx, ry, p)
    local dx, dy = math.abs((x + 0.5 - ecx) / rx), math.abs((y + 0.5 - ecy) / ry)
    return dx ^ p + dy ^ p <= 1
  end
  local RIM = { cy = 7.4, rx = 18.6, ry = 5.0 }
  local WAT = { cy = 7.2, rx = 15.6, ry = 3.0 }
  local function inRim(x, y) return sell(x, y, cx, RIM.cy, RIM.rx, RIM.ry, 2.5) end
  local function inLip(x, y) return sell(x, y, cx, RIM.cy + 1.6, RIM.rx, RIM.ry, 2.5) end
  local function inWater(x, y) return ell(x, y, cx, WAT.cy, WAT.rx, WAT.ry) end
  local function under(x, y)
    if y < 11 or y > 16 then return false end
    local hw = 6 + 12.2 * math.sqrt(math.max(0, 1 - ((y + 0.5 - 11) / 6.2) ^ 2))
    return math.abs(x + 0.5 - cx) <= hw
  end
  local m = Mask(W, H)
  for y = 0, H - 1 do
    for x = 0, W - 1 do
      local u = (x + 0.5 - cx) / RIM.rx
      local c
      if inWater(x, y) then
        local v = (y + 0.5 - WAT.cy) / WAT.ry
        c = (v < -0.5) and "N" or ((v < 0.15) and "A" or "a")
        if v > 0.6 and math.abs(u) < 0.45 then c = "c" end
      elseif inRim(x, y) then
        if y + 0.5 < RIM.cy then
          -- inner back wall right above the water is in shade, the top of the rim is lit
          c = inWater(x, y + 1) and "S" or ((u < 0.1 and u > -0.85) and "W" or "s")
        else
          c = inWater(x, y - 1) and ((u < 0.3) and "W" or "s") or ((u < -0.75) and "W" or ((u < 0.55) and "s" or "S"))
        end
      elseif inLip(x, y) then
        c = (u < -0.55) and "s" or ((u < 0.5) and "S" or "-")
      elseif under(x, y) then
        local v = (y - 11) / 5
        c = (u < -0.45) and "S" or ((u < 0.35) and "-" or "=")
        if v > 0.6 and u < 0.1 then c = "-" end
        if v > 0.6 and u >= 0.1 then c = "=" end
      end
      if c then mset(m, x, y, c) end
    end
  end
  put(cv, m, "K")
  -- shadow line under the lip
  for x = 0, W - 1 do
    for y = 10, 14 do
      if inLip(x, y) and not inLip(x, y + 1) and under(x, y + 1) and cv:get(x, y + 1) ~= "K" then cv:set(x, y + 1, "=") end
    end
  end  -- stone specks, a small chip, moss
  for _, p in ipairs({ { 8, 14 }, { 13, 15 }, { 26, 14 }, { 31, 13 }, { 18, 20 }, { 6, 10 }, { 33, 6 } }) do
    local c = cv:get(p[1], p[2])
    if c == "s" or c == "W" then cv:set(p[1], p[2], "S") elseif c == "S" then cv:set(p[1], p[2], "-") end
  end
  stamp(cv, 3, 10, { "vV", "VF" })
  stamp(cv, 2, 9, { "v" })
  stamp(cv, 30, 4, { ".vv", "vVF" })
  stamp(cv, 12, 19, { "vV" })
  stamp(cv, 25, 20, { "VvF" })

  local f1, f2 = copy(cv), copy(cv)
  -- sky reflections and ripples on the water
  for x = 10, 13 do f1:set(x, 6, "a") end; f1:set(11, 6, "H"); f1:set(12, 6, "H")
  for x = 23, 27 do f1:set(x, 8, "c") end; f1:set(25, 8, "H")
  f1:set(16, 9, "H"); f1:set(17, 9, "c")
  for x = 12, 15 do f2:set(x, 7, "c") end; f2:set(13, 7, "H")
  for x = 25, 28 do f2:set(x, 7, "a") end; f2:set(26, 7, "H"); f2:set(27, 7, "H")
  f2:set(19, 9, "H"); f2:set(20, 9, "c")
  return {
    frames = {
      { name = "idle1", ms = 400, layers = { { name = "main", cv = f1 } } },
      { name = "idle2", ms = 400, layers = { { name = "main", cv = f2 } } },
    },
    tags = { { "idle", 1, 2 } },
    w = W, h = H,
  }
end
local GEN = { nest = nest, bath = bath }

px.run(function()
  local out = app.params.out or "."
  local only = app.params.only
  for id, fn in pairs(GEN) do
    if not only or only == id then
      local s = fn()
      px.writePxs(out .. "/prop." .. id .. ".pxs", {
        w = s.w, h = s.h, scale = 8,
        comment = { "Wazo : prop.nest / prop.bath ... (prop." .. id .. ").", "GENERE par art/props/props.lua : ne pas retoucher ici." },
        palette = PAL, frames = s.frames, tags = s.tags,
      })
      print("prop." .. id)
    end
  end
end)
