-- Mesange bleue (Cyanistes caeruleus) : petite et ronde ; calotte bleu azur
-- bordee de blanc ; face blanche ; trait noir de l'oeil a la nuque ; collier
-- noir qui entoure la joue jusqu'au petit menton noir ; dos vert-jaune ; ailes
-- et queue bleues, barre alaire blanche ; dessous jaune ; bec noir minuscule ;
-- pattes gris-bleu.
return function(B)
  return {
    name = "Mesange bleue",
    geo = {
      body = { 11.4, 15.6, 5.5, 4.3, -20 },
      head = { 15.8, 10.2, 3.8 },
      neck = 3,
      tail = { -4.0, 1.1, -8, 5.2, 1.3, 1.5 },
      wing = { -0.9, -0.8, 4.2, 2.3, -14, -5.8, 1.8, 0.9 },
      open = { 1, -2.4, 8.4, 2.2 },
    },
    ramps = {
      back = { "#34401c", "#7c9238", "#9cb04a", "#b8c862", "#ccd87c" },
      cap = { "#1c2c5c", "#3a6ac8", "#4f8ae0", "#6aa6f0", "#94c4ff" },
      white = { "#4a5068", "#c8d0e0", "#eef2f8", "#ffffff" },
      black = { "#141a30", "#1c2240", "#26304e", "#34406a" },
      yellow = { "#5a4a14", "#cfae26", "#f0d03a", "#fde45c", "#fff28c" },
      wing = { "#1c2c5c", "#3e68b8", "#5486d6", "#6ea2ea" },
      wingbar = { "#1c2c5c", "#dfe8f4", "#f6f9fc", "#ffffff" },
      flight = { "#1c2c5c", "#2e4c92", "#3c60aa", "#4c76c2" },
      tail = { "#1c2c5c", "#33549c", "#4068b4", "#5280cc" },
    },
    mat = function(part, x, y, G)
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        -- calotte bleue, lisere blanc dessous
        if v < -1.9 and u < 2.2 then return "cap" end
        -- trait sombre de l'oeil vers la nuque
        if v >= -1.3 and v < -0.3 and u < 0.8 then return "black" end
        -- collier sombre : arriere et dessous de la joue blanche
        local q = ((u - 0.7) / 2.5) ^ 2 + ((v - 1.0) / 1.65) ^ 2
        if q > 1 and v > -0.3 then return "black" end
        return "white"
      end
      -- menton noir, collier qui descend sur le cote du cou
      if v < 3.4 and u > -0.6 and t < 0.5 then return "black" end
      if v < 3.0 and u > -2.6 and t < 0 then return "black" end
      if t > -0.7 then return "yellow" end
      return nil
    end,
    beak = { rows = { "a", "c" }, dy = 0, map = { a = "#2e2a36", c = "#1a1820" } },
    legs = { xs = { -1, 1 }, c = { "#6a7c98", "#506078" } },
    eye = { dx = 0.6, dy = -1.2, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
