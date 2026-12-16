-- Chardonneret elegant (Carduelis carduelis) : masque rouge vif autour du
-- bec (front, lores, menton) ; calotte noire qui descend en barre derriere
-- la joue blanche ; gorge blanche ; dos et flancs beige-brun ; ventre blanc ;
-- ailes noires a large barre jaune d'or et pointes blanches ; queue noire
-- tachee de blanc ; bec conique pointu ivoire rose ; pattes rosees.
return function(B)
  return {
    name = "Chardonneret elegant",
    geo = {
      body = { 11.2, 15.4, 5.8, 4.4, -18 },
      head = { 15.6, 9.9, 3.8 },
      neck = 3,
      tail = { -4.2, 1.0, -8, 5.6, 1.3, 1.6, 1.2 },
      wing = { -1.0, -0.8, 4.6, 2.4, -12, -6.6, 1.8, 1.0 },
      open = { 1, -2.4, 9, 2.4 },
      barV = -0.2,
    },
    ramps = {
      back = { "#3e2c1c", "#9a7650", "#b89268", "#ceac80", "#e2c49a" },
      red = { "#5a1418", "#b82630", "#dc3a3c", "#f05a50", "#ff8a76" },
      black = { "#121016", "#18161c", "#24222a", "#363440", "#4c4a58" },
      white = { "#5a5050", "#d4ccc4", "#f0ebe4", "#fcfaf6", "#ffffff" },
      wing = { "#121016", "#1e1c24", "#2c2a34", "#403e4a" },
      wingbar = { "#4a3410", "#d8a414", "#f4c62a", "#ffe050", "#fff08a" },
      flight = { "#121016", "#1a181f", "#26242c", "#38363f" },
      tail = { "#121016", "#1a181f", "#26242c", "#38363f" },
      tipw = { "#5a5050", "#e8e4de", "#fcfaf6", "#ffffff" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        -- large barre jaune sur le milieu de l'aile
        if z ~= "tip" and v > -0.9 and v < 1.0 and u > -3.2 then return "wingbar" end
        -- pointes blanches des tertiaires
        if z == "flight" and u < -2.4 and v > 0.6 and (math.floor(x) + math.floor(y)) % 2 == 0 then return "tipw" end
        return "wing"
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.25 and a < 0.62 then return "wingbar" end
        return "wing"
      end
      if part == "tail" then
        local u, v = G.tl(x, y)
        if u > 3 and u < 4.5 and v > 0.2 then return "tipw" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        -- masque rouge : devant de la face, autour du bec
        if u > 1.4 - 0.15 * v and v > -2.6 and v < 2.4 then return "red" end
        -- calotte noire et barre noire derriere la joue
        if v < -1.4 then return "black" end
        if u < -1.6 then return "black" end
        return "white"
      end
      if u < -1.6 and v < 3.4 then return "black" end
      if t > 0.4 and s < 3 then return "white" end
      if v < 4.2 and u > -1 then return "white" end
      return nil
    end,
    beak = { rows = { "ab.", "cdd" }, dy = -1, map = { a = "#f4e0cc", b = "#dcc4ae", c = "#e8d0bc", d = "#c0a490" } },
    legs = { xs = { -1, 1 }, c = { "#c49a8c", "#a07a6e" } },
    eye = { dx = 0.4, dy = -1.4, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
