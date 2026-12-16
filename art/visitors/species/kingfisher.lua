-- Martin-pecheur d'Europe (Alcedo atthis) : trapu, grosse tete, tres long
-- bec en poignard noir, queue tres courte, pattes rouge vif minuscules ;
-- dessus bleu-vert eclatant, calotte et ailes piquetees de bleu clair,
-- bande azur electrique sur le dos ; lores et joue orange ; gorge blanche
-- et tache blanche sur le cote du cou ; moustache bleue ; dessous orange roux.
return function(B)
  local floor = math.floor
  return {
    name = "Martin-pecheur d'Europe",
    geo = {
      body = { 10.6, 15.8, 5.6, 4.6, -24 },
      head = { 14.6, 10.4, 4.2 },
      neck = 4.2,
      tail = { -4.2, 2.0, -36, 3.2, 1.2, 1.2 },
      wing = { -1.0, -0.6, 4.6, 2.5, -20, -5.4, 2.6, 1.0 },
      open = { 1, -2.6, 9, 2.5 },
    },
    ramps = {
      back = { "#0c2c44", "#1a72a8", "#2290c4", "#36acdc", "#5ccaf0" },
      azure = { "#0c3a50", "#3ac8f0", "#5adcff", "#8aecff", "#c0f8ff" },
      spot = { "#0c3a50", "#6ad0f0", "#8ae0ff", "#b4f0ff" },
      orange = { "#5a2a0c", "#d0661e", "#ec8030", "#f89a48", "#ffb466" },
      white = { "#4e5058", "#dcdee2", "#f2f3f5", "#ffffff" },
      wing = { "#0c2c44", "#1a6a96", "#2482b0", "#309cca" },
      flight = { "#0a2234", "#124c6c", "#185e84", "#20729c" },
      tail = { "#0a2234", "#1a5e8c", "#2072a4", "#2a88bc" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z = G.wz(x, y)
        if (z == "cov" or z == "bar") and (ix * 2 + iy) % 3 == 0 then return "spot" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v > 2.0 and u > -0.6 then return "white" end -- gorge
        if v > 1.0 and v <= 2.0 and u > -2.4 then return nil end -- moustache bleue
        if u > 1.6 and v > -1.2 and v <= 1.0 then return "orange" end -- lores
        if u > -2.2 and u < 0.2 and v > -0.6 and v <= 1.0 then return "orange" end -- joue
        if u <= -2.2 and v > -0.8 and v < 1.6 then return "white" end -- tache du cou
        if v < -1.0 and (ix + iy * 2) % 3 == 0 then return "spot" end
        return nil
      end
      if t < -2.6 then return "azure" end -- bande du dos
      if t > -0.8 then return "orange" end
      if u < -2 and v < 2.6 then return "white" end
      return nil
    end,
    beak = { rows = { "aaab", "ccc." }, dy = 0, map = { a = "#2a2630", b = "#3e3a44", c = "#1a161e" } },
    legs = { xs = { -1, 1 }, c = { "#f0503a", "#c83a2a" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#060408" } },
  }
end
