-- Merle a plastron (Turdus torquatus), male : merle noir sale, plumes du
-- dessous finement liserees de blanc (ecailles) ; large croissant BLANC sur la
-- poitrine ; panneau alaire gris argente ; bec jaune a pointe sombre ; pas de
-- cercle jaune a l'oeil ; pattes brunes.
return function(B)
  local floor = math.floor
  return {
    name = "Merle a plastron",
    geo = {
      body = { 10.4, 14.6, 6.8, 4.6, -20 },
      head = { 15.6, 8.6, 3.7 },
      neck = 3.2,
      tail = { -5.0, 1.4, -14, 6.4, 1.6, 1.9 },
      wing = { -1.4, -0.8, 5.2, 2.5, -16, -6.8, 2.4, 1.1 },
      open = { 1, -2.6, 10, 2.5 },
    },
    ramps = {
      back = { "#0c0a0c", "#1c191b", "#292527", "#383335", "#4a4446" },
      scale = { "#0c0a0c", "#4c4648", "#605a5c", "#746e70" },
      white = { "#3a3638", "#dcdad8", "#f4f3f1", "#ffffff" },
      wing = { "#0c0a0c", "#242022", "#322d2f", "#423c3e" },
      flight = { "#0c0a0c", "#5e5a60", "#747078", "#8a868e" },
      tail = { "#0c0a0c", "#181517", "#231f21", "#302b2d" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z, wu, wv = G.wz(x, y)
        if z == "tip" then return "wing" end
        if z == "flight" and (ix + iy * 2) % 4 == 0 then return "wing" end
        return nil
      end
      if part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      -- croissant blanc : bande courbe sous la gorge, pointes vers l'epaule
      local q = math.sqrt((u + 0.6) ^ 2 + (v + 0.6) ^ 2)
      if q > 4.4 and q < 6.7 and u > -2.4 then return "white" end
      if t > 0.8 and (ix + iy * 2) % 4 == 0 then return "scale" end
      return nil
    end,
    beak = { rows = { "aab", "cc." }, dy = 0, map = { a = "#f4c43a", b = "#4a3a28", c = "#d8a02a" } },
    legs = { xs = { -1, 1 }, c = { "#5e483c", "#46342a" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#1a1010" } },
  }
end
