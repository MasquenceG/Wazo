-- Pic vert (Picus viridis), male : grand pic ; dessus vert mousse ;
-- croupion jaune vif ; calotte rouge du front a la nuque ; masque noir autour
-- de l'oeil blanchatre ; moustache noire a centre rouge ; dessous gris-vert
-- pale ; remiges sombres tachetees de clair ; long bec gris ; souvent au sol,
-- posture a demi dressee.
return function(B)
  local floor = math.floor
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdx = 1, hdy = 1 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = 6, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -3, ba = -16, hdx = 1.2, hdy = 2.2, tail = 30, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -2, ba = -16, hdx = 1.2, hdy = 2.2, tail = 34, wing = "down", legs = "tuck" },
  }
  return {
    name = "Pic vert",
    poses = poses,
    geo = {
      body = { 10.6, 15.0, 6.8, 4.5, -38 },
      head = { 14.6, 8.6, 3.7 },
      neck = 3.2,
      tail = { -3.6, 3.0, -50, 4.8, 1.4, 1.0 },
      wing = { -1.4, -0.6, 5.2, 2.4, -40, -4.6, 4.2, 1.0 },
      open = { 0.5, -2.6, 10, 2.6 },
      openUp = 110,
    },
    ramps = {
      back = { "#1e3414", "#4e7a2a", "#609234", "#78aa44", "#90c058" },
      pale = { "#3a4430", "#b8c49a", "#cdd8b0", "#dee8c4" },
      red = { "#4a0c10", "#c42630", "#e03a3c", "#f05a54", "#ff8070" },
      black = { "#0c0a0e", "#141216", "#1e1c20", "#28262a" },
      yellow = { "#4a4410", "#d8cc2a", "#ece040", "#f8f064" },
      wing = { "#1e3414", "#4a7428", "#5a8a32", "#70a040" },
      flight = { "#1a2612", "#36481e", "#425a24", "#506c2c" },
      spot = { "#3a4430", "#a8b880", "#c0cc98", "#d4deb0" },
      tail = { "#1a2612", "#34461c", "#405622", "#4e682a" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z = G.wz(x, y)
        if (z == "flight" or z == "tip") and (ix + iy) % 2 == 0 and iy % 2 == 0 then return "spot" end
        return nil
      end
      if part == "tail" then
        local u, v = G.tl(x, y)
        if floor(u) % 2 == 1 then return "flight" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v < -1.2 and u > -3.4 then return "red" end -- calotte rouge
        if v >= -1.2 and v < 0.6 and u > -0.9 then return "black" end -- masque
        if v > 0.9 and v < 2.1 and u > -1.6 and u < 2.8 then
          if u > -0.2 and u < 1.6 then return "red" end
          return "black"
        end
        if v > 2.1 and u > -0.4 then return "pale" end
        return nil
      end
      if s < -4.6 and t < 0.8 then return "yellow" end -- croupion
      if t > -0.2 then return "pale" end
      return nil
    end,
    beak = { rows = { "aaab", "cc.." }, dy = 0, map = { a = "#6a6a72", b = "#4a4a52", c = "#3a3a42" } },
    legs = { xs = { 0, 2 }, c = { "#6a6e60", "#525648" } },
    eye = { dx = 0.4, dy = -0.8, rows = { "eE", "ee" }, map = { E = "#0c0a10", e = "#f0f0e4" } },
  }
end
