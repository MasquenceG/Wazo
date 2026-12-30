-- ===========================================================================
-- Wazo : icones 16x16 des accessoires de cou (boutique, Style, carnet).
-- Les versions portees sont dans wear.lua ; memes teintes, memes idees.
--
--   & $ase lua art\acc\icons.lua --out art\acc
--   puis .\tools\build-art.ps1
-- Ecrit art/acc/acc.neck.<nom>.pxs
-- ===========================================================================
local px = dofile("/app/lib/pixel.lua")
local floor, abs, sqrt = math.floor, math.abs, math.sqrt

-- palette : une lettre = une couleur
local PAL = {
  { "K", "2e1d26" }, { "W", "ffffff" }, { "w", "fff6e6" }, { "g", "dccfd2" }, { "G", "8c7480" },
  { "R", "f2584e" }, { "r", "c62f3f" }, { "d", "841d3a" },
  { "Y", "fff1a8" }, { "y", "ffd84f" }, { "o", "e3a234" }, { "b", "8f5a22" },
  { "P", "ffd6e2" }, { "p", "f7a1bf" }, { "q", "d8668e" }, { "Q", "8e3560" },
  { "V", "b5dc63" }, { "v", "6cb04a" }, { "n", "3a7d44" }, { "N", "24513f" },
  { "L", "f3e8f0" }, { "l", "c9b7cc" }, { "m", "7f6a88" },
}
local RED, GOLD, PINK, GREEN, PEARL = { "R", "r", "d" }, { "Y", "y", "o" }, { "P", "p", "q" }, { "V", "v", "n" }, { "W", "L", "l" }

local function E(x, y, cx, cy, rx, ry) return ((x - cx) / rx) ^ 2 + ((y - cy) / ry) ^ 2 < 1 end
local function ball(cx, cy, rx, ry, r)
  return function(x, y)
    if not E(x, y, cx, cy, rx, ry) then return end
    local s = (x - cx) / rx * 0.55 + (y - cy) / ry * 0.75
    return s < -0.42 and r[1] or (s < 0.35 and r[2] or r[3])
  end
end

local function icon()
  local I = { c = {} }
  function I.piece(fn, edge)
    local S = {}
    for y = 0, 15 do for x = 0, 15 do local c = fn(x + 0.5, y + 0.5); if c then S[y * 16 + x] = c end end end
    if edge then
      for i in pairs(S) do
        local x, y = i % 16, i // 16
        for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
          local X, Y = x + d[1], y + d[2]
          if X >= 0 and Y >= 0 and X < 16 and Y < 16 and not S[Y * 16 + X] then I.c[Y * 16 + X] = edge end
        end
      end
    end
    for i, c in pairs(S) do I.c[i] = c end
  end
  function I.dot(x, y, c) I.c[y * 16 + x] = c end
  return I
end
-- tour de cou ouvert vers le haut
local function collar(I, r0, r1, r, cy)
  I.piece(function(x, y)
    local d = sqrt((x - 8) ^ 2 + ((y - (cy or 2)) * 1.05) ^ 2)
    if y > (cy or 2) - 0.6 and d > r0 and d < r1 then return x < 7 and r[1] or (x > 11 and r[3] or r[2]) end
  end, "K")
end
local function chain(I)
  for i = 0, 7 do
    local y = 1 + i
    local dx = floor(6.6 * sqrt(math.max(0, 1 - (i / 8.2) ^ 2)) + 0.5)
    I.dot(8 - dx - 1 + 1, y, i % 2 == 0 and "y" or "b"); I.dot(8 + dx - 1, y, i % 2 == 0 and "o" or "b")
  end
end

local ICONS = {
  berries = function(I)
    for i, p in ipairs({ { 2, 2 }, { 14, 2 }, { 2, 6 }, { 14, 6 }, { 5, 9 }, { 11, 9 } }) do
      I.piece(ball(p[1], p[2], 1.9, 1.9, RED), "K")
      I.dot(floor(p[1]) - 1, floor(p[2]) - 1, "P")
    end
    I.piece(function(x, y) if E(x, y, 5.2, 13.2, 2.8, 1.5) or E(x, y, 10.8, 13.2, 2.8, 1.5) then return y < 13 and "V" or "v" end end, "K")
    I.piece(ball(8, 11, 1.9, 1.9, RED), "K")
    I.dot(7, 10, "P")
  end,
  scarf = function(I)
    local function st(k) return k % 3 == 0 end
    for _, t in ipairs({ { 5.4, 14.5, -0.12 }, { 10, 12.5, 0.14 } }) do
      I.piece(function(x, y)
        local cx = t[1] + (y - 7) * t[3]
        if y > 6 and y < t[2] and abs(x - cx) < 2 then
          if y > t[2] - 1.4 then return floor(x) % 2 == 0 and "w" or nil end
          return st(floor(y / 1.5)) and "w" or (x < cx and "R" or "r")
        end
      end, "K")
    end
    I.piece(function(x, y)
      if E(x, y, 8, 4.8, 7, 3.8) and not E(x, y, 8, 2.6, 4.2, 1.6) then
        if floor((x + y * 0.4) / 1.7) % 3 == 0 then return "w" end
        return y < 4 and "R" or (y > 6.8 and "d" or "r")
      end
    end, "K")
  end,
  bell = function(I)
    collar(I, 5, 7, RED)
    I.piece(ball(8, 10.6, 4.1, 4, GOLD), "K")
    for x = 5, 10 do I.dot(x, 11, "b") end
    I.dot(7, 12, "K"); I.dot(8, 12, "K"); I.dot(7, 13, "K"); I.dot(8, 13, "K")
  end,
  heart = function(I)
    for _, sd in ipairs({ -1, 1 }) do
      I.piece(function(x, y)
        local t = (x - 8) * sd
        if t > 0 and t < 6.6 and abs(y - 5) < 1 + t * 0.5 then return y < 4.5 and "P" or (y > 6 and "q" or "p") end
      end, "Q")
    end
    I.piece(function(x, y)
      local dx, dy = abs(x - 8), y - 8
      if (dy < 0.6 and E(dx, dy, 2.2, -0.6, 2.5, 2.4)) or (dy >= -0.6 and dx + dy * 0.9 < 4.9) then return (x < 7.4 and dy < 0.4) and "R" or (x > 10 and "d" or "r") end
    end, "K")
    I.dot(5, 6, "P")
  end,
  pearls = function(I)
    for _, p in ipairs({ { 2, 2 }, { 14, 2 }, { 2, 5 }, { 14, 5 }, { 4, 8 }, { 12, 8 } }) do
      I.piece(function(x, y) if abs(x - p[1]) < 1 and abs(y - p[2]) < 1 then return (x < p[1] and y < p[2]) and "W" or ((x > p[1] and y > p[2]) and "l" or "L") end end, "m")
    end
    I.piece(ball(8, 10.5, 3.1, 3.1, PEARL), "m")
  end,
  cape = function(I)
    I.piece(function(x, y)
      local w = 3.6 + (y - 3) * 0.34
      if y > 3 and y < 14.4 and abs(x - 8) < w then
        if y > 12.8 then return x < 8 and "y" or "o" end
        local k = floor((x - 8) / (0.7 + (y - 3) * 0.05) + 40) % 4
        return k == 0 and "d" or (k == 1 and "R" or "r")
      end
    end, "K")
    I.piece(function(x, y) if E(x, y, 8, 3.2, 5.4, 2.4) then return y > 4.2 and "g" or "w" end end, "K")
    I.dot(5, 3, "K"); I.dot(10, 3, "K")
    I.piece(ball(8, 4.6, 1.6, 1.5, GOLD), "b")
  end,
  clover = function(I)
    chain(I)
    I.piece(function(x, y) if abs(x - 8.6 - (y - 12) * 0.3) < 0.9 and y > 11 and y < 15 then return "n" end end, "N")
    for _, m in ipairs({ { -2.1, -2.1, 1 }, { 2.1, -2.1, 2 }, { -2.1, 2.1, 2 }, { 2.1, 2.1, 3 } }) do
      I.piece(function(x, y) if E(x, y, 8 + m[1], 9.4 + m[2], 2.2, 2.2) then return (m[3] == 1 or (m[3] == 2 and y < 8.5 + m[2])) and "V" or (m[3] == 3 and "n" or "v") end end, "N")
    end
  end,
  locket = function(I)
    chain(I)
    I.piece(ball(8, 10.2, 4.2, 4.5, GOLD), "b")
    for _, m in ipairs({ { 6, 9, "R" }, { 7, 9, "R" }, { 9, 9, "r" }, { 6, 10, "R" }, { 7, 10, "R" }, { 8, 10, "r" }, { 9, 10, "r" }, { 7, 11, "r" }, { 8, 11, "d" } }) do I.dot(m[1], m[2], m[3]) end
  end,
}

px.run(function()
  for name, fn in pairs(ICONS) do
    local I = icon()
    fn(I)
    local o = { "# genere par art/acc/icons.lua", "size 16 16", "scale 12", "palette", ". transparent" }
    local used = {}
    for _, c in pairs(I.c) do used[c] = true end
    for _, p in ipairs(PAL) do if used[p[1]] then o[#o + 1] = p[1] .. " #" .. p[2] end end
    o[#o + 1] = "frame 1000"
    o[#o + 1] = "layer objet"
    for y = 0, 15 do local r = {}; for x = 0, 15 do r[#r + 1] = I.c[y * 16 + x] or "." end; o[#o + 1] = table.concat(r) end
    local fh = io.open(app.params.out .. "/acc.neck." .. name .. ".pxs", "w"); fh:write(table.concat(o, "\n") .. "\n"); fh:close()
  end
end)
