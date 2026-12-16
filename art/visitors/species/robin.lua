-- Rouge-gorge familier (Erithacus rubecula) : rond, dos brun olive ; face et
-- poitrine orange vif (du front a la poitrine, l'oeil dedans), bordees d'un
-- lisere gris-bleu sur les cotes du cou ; ventre blanc ; gros oeil noir ;
-- bec fin sombre ; pattes fines brun rose.
return function(B)
  local E = B.E
  return {
    name = "Rouge-gorge familier",
    geo = {
      body = { 11, 15.2, 6.0, 4.7, -22 },
      head = { 15.6, 9.6, 3.9 },
      neck = 3,
      tail = { -4.4, 1.4, -14, 5.4, 1.5, 1.8 },
      wing = { -1.0, -0.9, 4.6, 2.5, -16, -6.2, 2.0, 1.0 },
      open = { 1, -2.5, 9, 2.4 },
    },
    ramps = {
      back = { "#35271e", "#5c4531", "#7a6045", "#957a57", "#ae946d" },
      wing = { "#35271e", "#5a4430", "#755b40", "#917554" },
      wingbar = { "#35271e", "#8a6e4c", "#a8885e", "#bfa074" },
      flight = { "#35271e", "#45342a", "#5e4734", "#7a6046" },
      tail = { "#35271e", "#4a3727", "#614a34", "#7a6146" },
      orange = { "#6b2c16", "#c4582a", "#e2763a", "#f3974f", "#ffbb75" },
      grey = { "#3d3a44", "#6f7a8c", "#909db0", "#aab6c6" },
      belly = { "#6b5a50", "#cfc3b4", "#ebe3d6", "#faf6ee", "#ffffff" },
    },
    mat = function(part, x, y, G)
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      local q = ((u - 1.5) / 4.5) ^ 2 + ((v - 3.6) / 6.4) ^ 2
      if t > 1.7 and s < 3.2 then return "belly" end
      if q <= 1 and v > -2.8 then return "orange" end
      if q <= 1.45 and v > -2.4 and u < 1 then return "grey" end
      return nil
    end,
    beak = { rows = { "ab", "c." }, dy = 0, map = { a = "#4a3a34", b = "#2e2224", c = "#241a1a" } },
    legs = { xs = { -1, 1 }, c = { "#a07868", "#7a5648" } },
    eye = { dx = 0.6, dy = -1.2, map = { H = "#ffffff", E = "#1e1422" } },
  }
end
