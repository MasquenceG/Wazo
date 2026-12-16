-- Pic epeiche (Dendrocopos major), male : posture dressee, appuye sur sa
-- queue raide ; dessus noir avec grande tache ovale blanche a l'epaule et
-- remiges barrees de points blancs ; face blanche, calotte noire, nuque
-- rouge (male) ; moustache noire reliee a la nuque et descendant sur le cou ;
-- dessous blanc chamois ; sous-caudales rouge vif ; bec fort gris-noir ;
-- pattes grises. En vol : corps horizontal.
return function(B)
  local floor = math.floor
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdx = 1, hdy = 0 }, -- petit coup de tete
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = 8, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -2, ba = -22, bdx = -0.5, hdx = 1.6, hdy = 3.2, tail = 50, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -1, ba = -22, bdx = -0.5, hdx = 1.6, hdy = 3.2, tail = 54, wing = "down", legs = "tuck" },
  }
  return {
    name = "Pic epeiche",
    poses = poses,
    geo = {
      body = { 10.8, 14.4, 6.2, 4.0, -60 },
      head = { 14.2, 7.6, 3.6 },
      neck = 3.0,
      tail = { -2.2, 4.4, -72, 4.4, 1.3, 1.0 },
      wing = { -1.4, -0.4, 4.8, 2.2, -62, -2.6, 5.0, 1.0 },
      open = { 0.5, -2.4, 9.5, 2.5 },
      openUp = 108, openDown = 214,
    },
    ramps = {
      back = { "#0c0a10", "#16141a", "#201e26", "#2c2a32", "#3a3842" },
      white = { "#4e4a4c", "#dedad4", "#f2f0ea", "#ffffff" },
      buff = { "#4e4640", "#d8ccba", "#ece2d2", "#f8f2e6" },
      red = { "#4a0c12", "#c41e2e", "#e0303a", "#f24a50", "#ff7070" },
      wing = { "#0c0a10", "#18161c", "#222026", "#2e2c34" },
      flight = { "#0c0a10", "#141218", "#1e1c22", "#28262e" },
      tail = { "#0c0a10", "#141218", "#1e1c22", "#28262e" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "cov" and u > -1.6 then return "white" end -- grande tache d'epaule
        if (z == "flight" or z == "tip") and iy % 2 == 0 and ix % 2 == 1 then return "white" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a < 0.35 and p > 0 then return "white" end
        if a > 0.35 and (ix + iy) % 2 == 0 then return "white" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v < -1.5 then
          if u > 1.8 then return "buff" end -- front chamois
          return nil -- calotte noire
        end
        if u < -1.4 and v < 0.6 then return "red" end -- nuque rouge
        if v > 0.8 and v < 2.0 and u > -2.6 then return nil end -- moustache
        if u < -1.6 then return nil end -- trait noir sur le cou
        return "white"
      end
      if t > 0.4 and s < -2.6 then return "red" end -- sous-caudales
      if t > -0.2 then return "buff" end
      if v < 3.6 and u > -1.6 then return "white" end
      return nil
    end,
    beak = { rows = { "aab", "cc." }, dy = 0, map = { a = "#4a4650", b = "#5e5a64", c = "#2a2630" } },
    legs = { xs = { 0, 2 }, c = { "#5e5e66", "#46464e" } },
    eye = { dx = 0.2, dy = -1.0, map = { H = "#ffffff", E = "#060408" } },
  }
end
