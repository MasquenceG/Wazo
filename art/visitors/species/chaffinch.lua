-- Pinson des arbres (Fringilla coelebs), male : calotte et nuque gris-bleu,
-- front noir ; joues et poitrine rose-roux ; ventre blanchatre ; dos brun
-- chatain ; ailes noires a grande tache blanche d'epaule et barre blanche,
-- remiges lisere jaunatre ; queue sombre bordee de blanc ; bec conique
-- gris-bleu ; pattes brun rose.
return function(B)
  return {
    name = "Pinson des arbres",
    geo = {
      body = { 11, 15.3, 6.1, 4.5, -18 },
      head = { 15.6, 9.9, 3.8 },
      neck = 3,
      tail = { -4.4, 1.2, -10, 6.0, 1.3, 1.6, 0.9 },
      wing = { -1.0, -0.9, 4.7, 2.4, -14, -6.6, 2.0, 1.0 },
      open = { 1, -2.5, 9, 2.4 },
      barV = 0.3,
    },
    ramps = {
      back = { "#3a2418", "#7a4a30", "#946040", "#ac7852", "#c08e66" },
      crown = { "#26304a", "#5c6c94", "#7486ae", "#90a2c6", "#a8b8d8" },
      pink = { "#5a2a22", "#b8645a", "#d4806e", "#e89c86", "#f6b8a0" },
      belly = { "#5a4a46", "#d6c8c2", "#efe4de", "#faf4f0" },
      black = { "#121014", "#16141a", "#222026", "#302e36" },
      white = { "#4e4e56", "#dcdce0", "#f4f4f4", "#ffffff" },
      wing = { "#121014", "#1c1a20", "#28262e", "#36343e" },
      flight = { "#121014", "#1c1a20", "#26242c", "#34323a" },
      edge = { "#3a3a20", "#a8a460", "#c8c27a", "#dcd894" },
      tail = { "#121014", "#26242c", "#34323a", "#44424c" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "cov" and u > -0.4 then return "white" end -- epaulette blanche
        if z == "bar" then return "white" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a < 0.35 and p > 0 then return "white" end
        if a > 0.35 and a < 0.48 then return "white" end
        return nil
      end
      if part == "tail" then
        local u, v = G.tl(x, y)
        if v > 1.0 and u > 3.0 and u < 4.2 then return "white" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if u > 2.0 and v < -0.9 then return "black" end -- front noir
        if v < -1.1 or u < -1.9 then return "crown" end
        return "pink"
      end
      if u < -1.8 and v < 2.8 then return "crown" end
      if t > 1.8 and s < 1.5 then return "belly" end
      if t > -0.6 then return "pink" end
      return nil
    end,
    beak = { rows = { "aa.", "abb", "cc." }, dy = -1, map = { a = "#a4b0c8", b = "#8494b0", c = "#6a7890" } },
    legs = { xs = { -1, 1 }, c = { "#a88070", "#86645a" } },
    eye = { dx = 0.4, dy = -1.3, map = { H = "#ffffff", E = "#1a1014" } },
  }
end
