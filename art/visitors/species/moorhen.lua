-- Gallinule poule-d'eau (Gallinula chloropus) : allure de petite poule
-- d'eau ; tete, cou et dessous gris ardoise presque noirs ; dos et ailes
-- brun olive ; liseré blanc le long du flanc ; queue relevee montrant les
-- sous-caudales blanches (centre noir) ; plaque frontale et bec rouges a
-- pointe jaune ; longues pattes vert-jaune a longs doigts, jarretiere rouge.
return function(B)
  local floor = math.floor
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdx = 1, hdy = 1, tail = 10 }, -- hoche la tete et la queue
    { tag = "hop", ms = 100, oy = 1, hdy = 1, tail = 6, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = -6, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -4, tail = -14, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, tail = -10, wing = "down", legs = "tuck" },
  }
  return {
    name = "Gallinule poule-d'eau",
    poses = poses,
    geo = {
      body = { 10.4, 13.6, 7.0, 5.0, -8 },
      head = { 16.2, 8.4, 3.3 },
      neck = 3.8,
      tail = { -5.6, -0.6, 30, 3.4, 1.8, 1.4 },
      wing = { -1.4, -1.0, 5.6, 2.8, -6, -6.8, 0.6, 1.1 },
      open = { 1, -2.8, 10, 2.8 },
    },
    ramps = {
      back = { "#1e1a12", "#4e4430", "#62563c", "#766a4a", "#8a7e5a" },
      slate = { "#0c0c12", "#22222e", "#2e2e3c", "#3c3c4c", "#4e4e62" },
      white = { "#4a4a52", "#dcdce0", "#f2f2f4", "#ffffff" },
      wing = { "#1e1a12", "#4a4030", "#5c503a", "#706246" },
      flight = { "#16140e", "#363024", "#443c2c", "#524836" },
      tail = { "#0c0c12", "#22222e", "#2e2e3c", "#3c3c4c" },
    },
    mat = function(part, x, y, G)
      if part == "tail" then
        local u, v = G.tl(x, y)
        if v > 0.3 and u < 2.6 then return "white" end -- sous-caudales blanches
        return nil
      end
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if v > 1.6 and u > -3.6 and u < 3.6 then return "white" end -- liseré du flanc
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then return "slate" end
      if t > 0.4 or v < 4.4 then return "slate" end
      return nil
    end,
    post = function(P, G, pose)
      -- plaque frontale rouge au-dessus du bec
      local row = math.floor(G.hy)
      local edge = 0
      for x = 23, 0, -1 do if P.C:filled(x, row) then edge = x; break end end
      P.set(edge, row - 1, "#e0402e"); P.set(edge, row - 2, "#c8302a"); P.set(edge - 1, row - 2, "#c8302a")
      P.set(edge, row - 3, "#4a1410"); P.set(edge - 1, row - 3, "#4a1410")
    end,
    beak = { rows = { "aab", "ac." }, dy = -1, map = { a = "#e0402e", b = "#f6d23a", c = "#b42e26" } },
    legs = { xs = { -1, 2 }, c = { "#b8c03a", "#98a02a" }, toes = 2, backToe = true, garter = "#d83a2e" },
    eye = { dx = 0.4, dy = -1.2, rows = { "HE", "EE" }, map = { H = "#ffffff", E = "#a01e1e" } },
  }
end
