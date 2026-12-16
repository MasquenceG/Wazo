-- Mesange a longue queue (Aegithalos caudatus) : boule minuscule, queue
-- plus longue que le corps (noire bordee de blanc) ; calotte et face
-- blanches, large bandeau noir au-dessus de l'oeil jusqu'a la nuque ; dos
-- noir, scapulaires roses ; dessous blanc, flancs et ventre roses ; ailes
-- sombres a liseres blancs ; oeil cerne d'orange ; bec minuscule ; pattes
-- sombres.
return function(B)
  return {
    name = "Mesange a longue queue",
    geo = {
      body = { 13.6, 16.2, 4.7, 4.2, -10 },
      head = { 17.2, 11.8, 3.3 },
      neck = 3.6,
      tail = { -3.4, 0.2, -4, 9.6, 0.9, 1.0 },
      wing = { -0.6, -0.4, 3.6, 2.2, -10, -4.8, 1.2, 0.9 },
      open = { 1, -2.2, 7.6, 2.1 },
      tailR = 1.1,
    },
    ramps = {
      back = { "#0e0c12", "#1a1820", "#24222a", "#302e36", "#3e3c46" },
      white = { "#5a4e56", "#dcd4da", "#f2eef0", "#fcfafb", "#ffffff" },
      black = { "#0e0c12", "#16141a", "#201e26", "#2c2a32" },
      pink = { "#5a2a3a", "#d48aa0", "#e8a4b6", "#f4c0cc", "#fcd8e0" },
      wing = { "#0e0c12", "#24222a", "#302e36", "#3e3c44" },
      edge = { "#5a4e56", "#d8d0d6", "#eee8ec", "#fcfafb" },
      flight = { "#0e0c12", "#1c1a20", "#26242a", "#323036" },
      tail = { "#0e0c12", "#18161c", "#222026", "#2e2c32" },
    },
    mat = function(part, x, y, G)
      if part == "tail" then
        local u, v = G.tl(x, y)
        if v > 0.4 and u > 1.5 then return "white" end
        return nil
      end
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "cov" and v < -0.6 then return "pink" end -- scapulaires
        if z == "flight" and v > 0.9 then return "edge" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v >= -2.5 and v < -0.6 and u < 1.6 then return "black" end -- bandeau
        return "white"
      end
      if t < -1.2 then return nil end -- dos noir
      if t < -0.2 then return "pink" end
      if s < 0.6 and t > 0.6 then return "pink" end
      return "white"
    end,
    beak = { rows = { "a" }, dy = 0, map = { a = "#26222a" } },
    legs = { xs = { -1, 1 }, c = { "#3a3440", "#2a2630" } },
    eye = {
      dx = 0.4, dy = -0.6,
      ring = { "....", "...r", "...r", ".rr." },
      map = { H = "#ffffff", E = "#0c0a10", r = "#e8885a" },
    },
  }
end
