-- Bergeronnette grise (Motacilla alba) : silhouette fine, longues pattes,
-- tres longue queue noire bordee de blanc ; front et face blancs ; calotte et
-- nuque noires ; gorge et grande bavette noires ; dos gris ; ventre blanc ;
-- ailes noires a liseres blancs (deux barres) ; bec fin noir ; pattes noires.
return function(B)
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1, tail = 14 }, -- elle hoche la queue
    { tag = "hop", ms = 100, oy = 1, hdy = 1, tail = 10, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = -6, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -4, tail = -2, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, tail = 4, wing = "down", legs = "tuck" },
  }
  return {
    name = "Bergeronnette grise",
    poses = poses,
    geo = {
      body = { 12.4, 14.8, 5.8, 3.8, -12 },
      head = { 17.0, 10.0, 3.4 },
      neck = 2.6,
      tail = { -4.6, 0.6, 2, 9.0, 1.2, 1.2 },
      wing = { -1.4, 0.0, 4.4, 2.0, -8, -6.6, 1.2, 0.9 },
      open = { 1, -2.2, 9, 2.2 },
      barV = -0.4,
    },
    ramps = {
      back = { "#2e3038", "#7e828e", "#9a9eaa", "#b4b8c2", "#cacdd6" },
      black = { "#0e0c12", "#16141a", "#201e26", "#2c2a34", "#3a3844" },
      white = { "#4a4c58", "#d4d6de", "#eef0f4", "#fafbfd", "#ffffff" },
      wing = { "#0e0c12", "#1e1c24", "#2a2832", "#38363f" },
      wingbar = { "#4a4c58", "#dcdee4", "#f2f3f6", "#ffffff" },
      flight = { "#0e0c12", "#1a1820", "#26242c", "#32303a" },
      tail = { "#0e0c12", "#18161c", "#24222a", "#302e36" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "flight" and v > 1.0 and u > -3.5 then return "wingbar" end
        return nil
      end
      if part == "tail" then
        local u, v = G.tl(x, y)
        if v > 0.5 then return "white" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v > 1.3 then return "black" end -- gorge
        if v < -1.0 and u < 1.4 then return "black" end -- calotte
        if u < -1.6 and v < 1.4 then return "black" end -- nuque
        return "white"
      end
      if v < 5.4 and u > -2.2 and t < 1.2 then return "black" end -- bavette
      if u < -1.6 and v < 2.4 then return "black" end
      if t > -0.4 then return "white" end
      return nil
    end,
    beak = { rows = { "ab", "c." }, dy = 0, map = { a = "#2e2a32", b = "#1e1a22", c = "#16141a" } },
    legs = { xs = { -1, 1 }, c = { "#2a2630", "#1e1a22" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
