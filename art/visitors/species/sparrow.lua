-- Moineau domestique (Passer domesticus), male : trapu, gros bec conique
-- sombre ; calotte grise ; large bande marron de l'oeil a la nuque ; joues
-- gris pale ; lores et bavette noirs (du menton au haut de la poitrine) ; dos
-- marron strie de noir et de chamois ; barre alaire blanche ; dessous gris
-- clair ; pattes brun rose.
return function(B)
  local floor = math.floor
  return {
    name = "Moineau domestique",
    geo = {
      body = { 11, 15.3, 6.1, 4.7, -18 },
      head = { 15.6, 9.9, 3.9 },
      neck = 3.2,
      tail = { -4.3, 1.2, -10, 5.2, 1.4, 1.6 },
      wing = { -1.0, -0.9, 4.7, 2.5, -14, -6.4, 2.0, 1.0 },
      open = { 1, -2.5, 9, 2.4 },
      barV = -0.5,
    },
    ramps = {
      back = { "#3a2618", "#7a5030", "#9a6a40", "#b48552", "#c89c66" },
      streak = { "#2a1c14", "#2e1e16", "#3c281c", "#4a3222" },
      crown = { "#3a3a44", "#7c7c86", "#9a9aa4", "#b4b4bc" },
      chest = { "#3a2014", "#7e3c1e", "#a04e26", "#bc6634" },
      cheek = { "#4e4e56", "#bcbcc0", "#dcdcdc", "#f0f0ee" },
      black = { "#121014", "#16141a", "#222026", "#302e36" },
      belly = { "#4e4e56", "#a8a8ae", "#c6c6ca", "#dddddf", "#ececee" },
      wing = { "#3a2618", "#80522e", "#a06a3c", "#ba8450" },
      wingbar = { "#4e4e56", "#e6e2da", "#f8f6f0", "#ffffff" },
      flight = { "#2e2016", "#4e3624", "#664630", "#7e5a3e" },
      tail = { "#2e2016", "#4a3424", "#5e4430", "#74583e" },
    },
    mat = function(part, x, y, G)
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if u > 1.4 and v > -1.3 and v < 0.6 then return "black" end -- lores
        if v > 1.4 and u > -0.6 then return "black" end -- menton
        if v < -1.7 then return "crown" end
        if v < -0.2 and u < 0.4 then return "chest" end
        if u < -1.7 and v < 2.6 then return "chest" end
        if v < -0.4 then return "crown" end
        return "cheek"
      end
      -- bavette noire sur la gorge et le haut de la poitrine
      if u > -0.4 and v < 4.8 and t < 1.2 then return "black" end
      if u < -1.5 and v < 2.8 then return "chest" end
      if t > -0.4 then return "belly" end
      -- dos strie
      local ix, iy = floor(x), floor(y)
      if (ix * 2 + iy * 3) % 5 == 0 then return "streak" end
      return nil
    end,
    beak = { rows = { "aa.", "abb", "cc." }, dy = -1, map = { a = "#4a4650", b = "#34303a", c = "#262228" } },
    legs = { xs = { -1, 1 }, c = { "#b08878", "#8c6a5c" } },
    eye = { dx = 0.4, dy = -1.3, map = { H = "#ffffff", E = "#1a1014" } },
  }
end
