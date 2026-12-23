-- Grimpereau des jardins (Certhia brachydactyla) : minuscule grimpeur, dresse
-- contre l'ecorce, appuye sur sa queue raide ; dessus brun marbre de creme ;
-- sourcil blanc ; dessous blanc, flancs laves de brun ; barre alaire
-- chamois ; bec fin et arque.
return function(B)
  local floor = math.floor
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdx = -1 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -4, ba = -18, hdx = 1.4, hdy = 2.0, tail = 34, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, ba = -18, hdx = 1.4, hdy = 2.0, tail = 34, wing = "down", legs = "tuck" },
  }
  return {
    name = "Grimpereau des jardins",
    poses = poses,
    geo = {
      body = { 11.0, 17.0, 5.2, 3.3, -54 },
      head = { 13.6, 11.0, 3.1, 3.1 },
      neck = 3.0,
      tail = { -2.6, 3.0, -58, 3.3, 1.2, 0.8 },
      wing = { -1.2, -0.2, 4.2, 1.9, -56, -3.2, 4.2, 0.9 },
      open = { 0.4, -2.0, 8.4, 2.2 },
    },
    ramps = {
      back = { "#2e2016", "#6e5036", "#866446", "#9e7a58", "#b28e6a" },
      streak = { "#2e2016", "#ccb48e", "#dec8a4", "#ecdaba" },
      white = { "#544c4c", "#cfcbc6", "#eae7e2", "#fbf9f6", "#ffffff" },
      flank = { "#544c4c", "#bca68c", "#cfbaa0", "#decbb4" },
      wing = { "#2e2016", "#6a4c34", "#806044", "#967454" },
      bar = { "#2e2016", "#d8bc88", "#e8d0a0", "#f4e0b8" },
      flight = { "#22170f", "#46321f", "#584230", "#6a523c" },
      tail = { "#22170f", "#6a4e34", "#7e6042", "#927252" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      local u, v = G.hl(x, y)
      if part == "wing" then
        local z, wu, wv = G.wz(x, y)
        if wu < -0.6 and wu > -1.8 then return "bar" end
        if wu >= -0.6 and (ix * 2 + iy) % 4 == 0 then return "streak" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.45 and a < 0.62 then return "bar" end
        return nil
      end
      if part == "head" then
        if v > 1.0 and u > -1.4 then return "white" end
        if v > -2.0 and v < -0.9 and u < 2.0 then return "white" end -- sourcil
        if v <= -2.0 and (ix + iy) % 3 == 0 then return "streak" end
        return nil
      end
      if part ~= "body" then return nil end
      local s, t = G.bl(x, y)
      if t > -0.4 then
        if s < -2.4 then return "flank" end
        return "white"
      end
      if (ix * 2 + iy) % 4 == 0 then return "streak" end
      return nil
    end,
    beak = { rows = { "aaa.", "b..a" }, dy = 0, map = { a = "#3a2c28", b = "#c0a090" } },
    legs = { xs = { 1, 2 }, c = { "#a8897a", "#8a6c5e" } },
    eye = { dx = 0.2, dy = -0.4, map = { H = "#ffffff", E = "#120c0c" } },
  }
end
