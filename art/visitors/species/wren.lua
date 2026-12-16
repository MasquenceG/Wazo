-- Troglodyte mignon (Troglodytes troglodytes) : minuscule boule brun roux,
-- queue courte dressee a la verticale ; ailes, queue et flancs finement
-- barres de brun sombre ; long sourcil chamois pale ; dessous chamois clair ;
-- bec fin, un peu arque ; pattes brun rose.
return function(B)
  local floor = math.floor
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1, tail = 10 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, tail = 12, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = -8, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -4, tail = -30, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, tail = -24, wing = "down", legs = "tuck" },
  }
  return {
    name = "Troglodyte mignon",
    poses = poses,
    geo = {
      body = { 12.4, 16.4, 5.0, 4.2, -12 },
      head = { 16.0, 12.2, 3.4 },
      neck = 3.4,
      tail = { -3.8, -1.4, 72, 6.8, 1.3, 1.5 },
      wing = { -0.8, -0.6, 3.8, 2.2, -10, -4.6, 1.0, 0.9 },
      open = { 1, -2.2, 7.6, 2.2 },
    },
    ramps = {
      back = { "#3a2214", "#8a5630", "#a46a3c", "#bc8250", "#cc9662" },
      bar = { "#3a2214", "#3e2414", "#4a2c1a", "#583420" },
      barL = { "#3a2214", "#6a4024", "#7a4a2a", "#8a5632" },
      fbar = { "#5a4430", "#9a7656", "#a8835f", "#b8916a" },
      pale = { "#5a4430", "#dcc09a", "#eed4b0", "#f8e4c4" },
      belly = { "#5a4430", "#c8a47c", "#dcba92", "#ecceaa" },
      wing = { "#3a2214", "#84522e", "#9c663a", "#b27c4c" },
      flight = { "#3a2214", "#6e4426", "#835432", "#98663e" },
      tail = { "#3a2214", "#76482a", "#8a5834", "#9e6a42" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "tail" then
        local u, v = G.tl(x, y)
        if u > 0.8 and floor(u + 0.5) % 2 == 0 then return "bar" end
        return nil
      end
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z ~= "cov" and ix % 2 == 0 then return "bar" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.35 and floor(a * 8) % 2 == 0 then return "bar" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v >= -1.5 and v < -0.6 and u > -3 and u < 1.8 then return "pale" end -- sourcil
        if v > 0.8 and u > -0.4 then return "pale" end
        return nil
      end
      if t > -0.2 then
        if s < 1.0 and iy % 2 == 0 then return "fbar" end -- flancs barres
        return "belly"
      end
      if s < 1.5 and iy % 2 == 1 and (ix + iy) % 3 ~= 0 then return "barL" end -- dos finement barre
      return nil
    end,
    beak = { rows = { "aa.", ".cc" }, dy = 0, map = { a = "#6a4a36", c = "#4a3226" } },
    legs = { xs = { -1, 1 }, c = { "#b08a70", "#8e6c56" } },
    eye = { dx = 0.4, dy = -1.0, map = { H = "#ffffff", E = "#1a1014" } },
  }
end
