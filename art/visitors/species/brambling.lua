-- Pinson du Nord (Fringilla montifringilla), male en hiver : tete et dos
-- noir-brun ecailles de chamois ; gorge, poitrine et epaule orange vif ;
-- ventre blanc, flancs tachetes de noir ; ailes noires a barre orange-chamois ;
-- croupion blanc ; bec jaunatre a pointe sombre ; pattes brun rose.
return function(B)
  local floor = math.floor
  return {
    name = "Pinson du Nord",
    geo = {
      body = { 11, 15.3, 6.1, 4.6, -18 },
      head = { 15.6, 9.9, 3.8 },
      neck = 3,
      tail = { -4.4, 1.2, -10, 5.8, 1.3, 1.6, 0.9 },
      wing = { -1.0, -0.9, 4.7, 2.4, -14, -6.6, 2.0, 1.0 },
      open = { 1, -2.5, 9, 2.4 },
      barV = -0.2,
    },
    ramps = {
      back = { "#1a1414", "#2e2420", "#3a2e28", "#4a3c32", "#5a4a3c" },
      scale = { "#3a2a1e", "#8a6a48", "#a4825a", "#b89870" },
      grey = { "#2a2a30", "#5a5a64", "#6e6e78", "#82828c" },
      orange = { "#5a2c0e", "#e07a26", "#f2943a", "#fcae56", "#ffc878" },
      white = { "#4e4a4a", "#dcd8d2", "#f2efea", "#ffffff" },
      spot = { "#1a1414", "#2a2220", "#3a302c", "#4a3e38" },
      wing = { "#1a1414", "#221c1c", "#2e2828", "#3c3434" },
      wingbar = { "#5a2c0e", "#d0864a", "#e8a462", "#f4bc7c" },
      flight = { "#1a1414", "#1e1a1a", "#2a2424", "#363030" },
      tail = { "#1a1414", "#221c1c", "#2e2828", "#3c3434" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "cov" and u > 0.2 then return "orange" end -- epaule orange
        if z == "bar" then return "wingbar" end
        if z == "flight" and v > 1.3 and u > -1 then return "white" end
        return "wing"
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a < 0.3 and p > 0 then return "orange" end
        if a > 0.3 and a < 0.45 then return "wingbar" end
        return "wing"
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v > 1.0 and u > -0.8 then return "orange" end -- gorge
        if v > -0.2 and u > -1.2 and u < 1.6 then return "grey" end -- joue grise
        if v < -1.6 and (ix * 3 + iy) % 7 == 0 then return "scale" end
        return nil
      end
      if t > 1.2 and s < 1.4 then
        if s < -0.4 and t < 2.6 and (ix + iy * 2) % 3 == 0 then return "spot" end
        return "white"
      end
      if t > -0.7 then return "orange" end
      if (ix * 3 + iy) % 5 == 0 then return "scale" end
      return nil
    end,
    beak = { rows = { "aa.", "abc", "dd." }, dy = -1, map = { a = "#e8c870", b = "#d0b060", c = "#3a3030", d = "#b09048" } },
    legs = { xs = { -1, 1 }, c = { "#b08a78", "#8c6c5c" } },
    eye = { dx = 0.4, dy = -1.3, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
