-- Grive litorne (Turdus pilaris) : grande grive ; tete et nuque gris bleute,
-- lores sombres ; dos brun chatain ; croupion gris ; queue noire ; gorge et
-- poitrine ocre jaune couvertes de taches noires en fer de lance ; ventre
-- blanc, flancs tachetes ; bec jaune a pointe sombre ; pattes brun sombre.
return function(B)
  local floor = math.floor
  return {
    name = "Grive litorne",
    geo = {
      body = { 10.6, 14.8, 6.8, 4.9, -16 },
      head = { 15.8, 8.9, 4.0 },
      neck = 3.2,
      tail = { -5.0, 1.2, -12, 7.0, 1.5, 1.9 },
      wing = { -1.0, -0.9, 5.0, 2.6, -12, -7.0, 2.0, 1.1 },
      open = { 1, -2.6, 9.5, 2.5 },
    },
    ramps = {
      back = { "#2e1c14", "#6e4026", "#88522e", "#a0663c", "#b47a4c" },
      grey = { "#2a2c34", "#7a808e", "#949aa8", "#acb2be", "#c2c8d2" },
      dark = { "#141216", "#1e1c22", "#2a2830", "#36343c" },
      ochre = { "#5a3e14", "#d4a04a", "#e6b85c", "#f2cc74", "#fadc90" },
      white = { "#4e4a46", "#d8d4cc", "#eeebe4", "#faf8f4" },
      spot = { "#141216", "#1e1a1c", "#2a2426", "#383032" },
      wing = { "#2e1c14", "#5e3a24", "#764a2e", "#8c5c3a" },
      flight = { "#221610", "#3e2a1e", "#4e3626", "#604430" },
      tail = { "#0e0c10", "#18161a", "#222026", "#2e2c32" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if u > 1.0 and v > -1.4 and v < 0.4 then return "dark" end -- lores
        if v > 1.2 and u > -0.6 then
          if (ix + iy * 2) % 3 == 0 and v > 2 then return "spot" end
          return "ochre"
        end
        return "grey"
      end
      if u < -1.8 and v < 2.6 then return "grey" end -- nuque
      if s < -4.6 and t < 0.6 then return "grey" end -- croupion
      if t > -0.6 then
        local front = s > 0.6
        if (ix * 2 + iy) % 3 == 0 and not (t > 2.6 and s < 0) then return "spot" end
        return front and "ochre" or "white"
      end
      return nil
    end,
    beak = { rows = { "aab", "cd." }, dy = 0, map = { a = "#f0c84a", b = "#5a4a30", c = "#d8aa3a", d = "#b08a30" } },
    legs = { xs = { -1, 2 }, c = { "#4e3c32", "#3a2c24" } },
    eye = { dx = 0.6, dy = -1.3, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
