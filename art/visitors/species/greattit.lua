-- Mesange charbonniere (Parus major) : tete noire brillante, grande joue
-- blanche sous l'oeil, cravate noire du menton au ventre (bande le long du
-- devant), dessous jaune vif, dos vert olive, tache jaune-vert sous la nuque,
-- ailes gris-bleu a barre blanche, queue gris-bleu bordee de blanc ; bec noir
-- court ; pattes gris-bleu.
return function(B)
  return {
    name = "Mesange charbonniere",
    geo = {
      body = { 11, 15.2, 6.0, 4.6, -20 },
      head = { 15.8, 9.5, 4.0 },
      neck = 3,
      tail = { -4.4, 1.2, -10, 6.0, 1.4, 1.6 },
      wing = { -1.0, -0.8, 4.6, 2.5, -14, -6.4, 2.0, 1.0 },
      open = { 1, -2.5, 9, 2.4 },
    },
    ramps = {
      back = { "#2c3a1e", "#5d7430", "#7d953e", "#9bb050", "#b4c66a" },
      nape = { "#2c3a1e", "#b8bc5a", "#d8da80", "#eeeea6" },
      black = { "#0c0a10", "#16141c", "#201e28", "#2a2834", "#3c3e56" },
      white = { "#4a4a56", "#c8ccd6", "#eef0f4", "#ffffff" },
      yellow = { "#5a4a14", "#c9a422", "#ecc834", "#fbe056", "#fff08a" },
      wing = { "#262a3a", "#56657e", "#73839c", "#93a2b8" },
      wingbar = { "#262a3a", "#d8dce4", "#f4f6f8", "#ffffff" },
      flight = { "#262a3a", "#3e4a5e", "#55627a", "#6e7c94" },
      tail = { "#262a3a", "#46526a", "#5c6982", "#76849c" },
    },
    mat = function(part, x, y, G)
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      -- joue blanche : sous l'oeil, jusqu'a l'arriere de la tete
      if ((u + 0.3) / 2.9) ^ 2 + ((v - 1.7) / 1.45) ^ 2 <= 1 and u < 2.6 then return "white" end
      if part == "head" then return "black" end
      -- cravate : bande noire le long du devant de la poitrine et du ventre
      if G.fMass(x + 1.8, y) > 0 and y > G.hy + 2 and y < G.by + G.bry - 0.5 then return "black" end
      if v < 4.2 and u > -1 then return "black" end -- gorge noire
      -- tache jaune-vert sous la nuque
      if u < -1.8 and v > 2.2 and v < 4.4 and t < -0.5 then return "nape" end
      if t > -0.6 then return "yellow" end
      return nil
    end,
    beak = { rows = { "ab", "c." }, dy = 0, map = { a = "#3a3640", b = "#24202a", c = "#1a1820" } },
    legs = { xs = { -1, 1 }, c = { "#6a7890", "#4e5a70" } },
    eye = { dx = 0.7, dy = -1.3, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
