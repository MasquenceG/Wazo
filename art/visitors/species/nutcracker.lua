-- Cassenoix mouchete (Nucifraga caryocatactes) : corvide trapu a grosse tete
-- et fort bec noir pointu ; corps brun chocolat crible de gouttes blanches ;
-- calotte brun sombre unie ; lores clairs ; ailes noir bleute ; dessous de
-- queue blanc ; queue courte, noire a bout blanc.
return function(B)
  local floor = math.floor
  return {
    name = "Cassenoix mouchete",
    geo = {
      body = { 10.0, 14.4, 6.6, 4.8, -20 },
      head = { 14.8, 8.4, 4.0, 3.6 },
      neck = 3.4,
      tail = { -4.8, 1.8, -20, 4.8, 1.8, 1.9 },
      wing = { -1.8, -0.6, 4.8, 2.4, -18, -6.0, 2.6, 1.1 },
      open = { 1, -2.6, 10, 2.8 },
    },
    ramps = {
      back = { "#22130c", "#54341f", "#69432a", "#7e5437", "#926647" },
      cap = { "#1a0e0a", "#2e1c14", "#3c271c", "#4c3326" },
      spot = { "#4a3a30", "#e2dace", "#f4efe6", "#ffffff" },
      white = { "#4a464a", "#d4d4d8", "#eeeef0", "#ffffff" },
      wing = { "#0a0a10", "#1a1c26", "#262a38", "#363c4e" },
      flight = { "#0a0a10", "#14151c", "#1e2029", "#2a2d39" },
      tail = { "#0a0a10", "#16171f", "#20232e", "#2c303e" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      local u, v = G.hl(x, y)
      if part == "tail" then
        local tu, tv = G.tl(x, y)
        if tu > 3.7 or tv > 0.5 then return "white" end
        return nil
      end
      if part == "wing" then
        local z, wu, wv = G.wz(x, y)
        if z == "cov" and wu > 1.5 and (ix + iy * 2) % 4 == 0 then return "spot" end
        return nil
      end
      if part == "head" then
        if v < -1.5 then return "cap" end
        if v > 0.3 and (ix + iy * 2) % 4 == 0 and iy % 2 == 0 then return "spot" end
        return nil
      end
      if part ~= "body" then return nil end
      local s, t = G.bl(x, y)
      if s < -4.0 and t > 0.6 then return "white" end -- sous-caudales
      if (ix + iy * 2) % 4 == 0 and (iy % 2 == 0 or v > 2) then return "spot" end
      return nil
    end,
    beak = { rows = { "aaa.", "bbbb" }, dy = 0, map = { a = "#3a3640", b = "#1a181e" } },
    legs = { xs = { -1, 2 }, c = { "#2a2428", "#1a161a" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#0a0608" } },
  }
end
