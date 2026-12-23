-- Macareux moine (Fratercula arctica), nuptial : petit alcide dresse ;
-- dessus, calotte et collier noirs ; grande face blanc-gris ; dessous blanc ;
-- enorme bec triangulaire : base gris-bleu, filet jaune, pointe rouge orange ;
-- oeil dans un triangle sombre cercle de rouge ; pattes orange palmees.
return function(B)
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -2, ba = -14, hdx = 1.4, hdy = 2.6, tail = 30, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -1, ba = -14, hdx = 1.4, hdy = 2.6, tail = 30, wing = "down", legs = "tuck" },
  }
  return {
    name = "Macareux moine",
    poses = poses,
    geo = {
      body = { 10.0, 14.6, 6.4, 4.8, -52 },
      head = { 13.0, 7.2, 4.1, 3.65 },
      neck = 3.0,
      tail = { -3.4, 4.0, -30, 2.4, 1.3, 1.2 },
      wing = { -2.4, 0.2, 5.0, 1.9, -62, -3.6, 5.0, 0.9 },
      open = { 0, -2.2, 8.0, 1.8 },
    },
    ramps = {
      back = { "#0c0a10", "#18161e", "#24222c", "#32303c", "#444252" },
      face = { "#4e505e", "#b8bcc8", "#d4d7df", "#e8eaef", "#f6f7f9" },
      white = { "#4e505e", "#ccd0da", "#e8eaf0", "#f8f9fb", "#ffffff" },
      wing = { "#0c0a10", "#1a1820", "#282630", "#363442" },
      flight = { "#0c0a10", "#16141a", "#201e26", "#2c2a34" },
      tail = { "#0c0a10", "#18161e", "#24222c", "#32303c" },
    },
    mat = function(part, x, y, G)
      local u, v = G.hl(x, y)
      if part == "head" then
        if v < -1.9 then return nil end -- calotte
        if u < -2.2 then return nil end -- nuque
        if v > 2.7 then return nil end -- collier
        return "face"
      end
      if part ~= "body" then return nil end
      if v < 5.4 then return nil end
      local s, t = G.bl(x, y)
      if t > -0.4 then return "white" end
      return nil
    end,
    beak = { rows = { ".yr...", "ggyrr.", "ggyror", "ggyrr.", ".gyr.." }, dy = -2, dx = -1,
      map = { g = "#566a8c", y = "#f6d25a", r = "#e84a22", o = "#f88a3a" } },
    legs = { xs = { 0, 2 }, c = { "#f27a24", "#e06014" }, toes = 2 },
    eye = { dx = -0.4, dy = -1.4, rows = { ".g.", "gEr", ".g." }, map = { k = "#3a3a48", E = "#0a080e", r = "#d83a28", g = "#6a7288" } },
  }
end
