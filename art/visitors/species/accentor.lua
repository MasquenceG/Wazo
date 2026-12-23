-- Accenteur alpin (Prunella collaris) : gros accenteur trapu ; tete et
-- poitrine gris cendre ; gorge blanche pointillee de noir ; flancs raies de
-- roux vif ; dos brun-gris raye ; couvertures noires ponctuees de deux rangs
-- blancs ; bec fin noir a base JAUNE ; pattes brun-rouge.
return function(B)
  local floor = math.floor
  return {
    name = "Accenteur alpin",
    geo = {
      body = { 10.8, 15.0, 6.4, 4.5, -14 },
      head = { 15.8, 9.8, 3.7 },
      neck = 3.4,
      tail = { -4.8, 0.8, -8, 5.0, 1.4, 1.5 },
      wing = { -1.4, -0.9, 4.9, 2.3, -10, -6.8, 1.6, 1.0 },
      open = { 1, -2.4, 9.5, 2.4 },
    },
    ramps = {
      back = { "#2e2620", "#7a6c5c", "#91826f", "#a69783", "#b9ab98" },
      stripe = { "#2e2620", "#443426", "#544232", "#64503e" },
      grey = { "#2e3038", "#7a7f8c", "#9297a4", "#a9aeb9", "#bec2cb" },
      rufous = { "#4a2010", "#a4481e", "#be5c2a", "#d2743e" },
      pale = { "#5a5450", "#c2bab0", "#d8d1c8", "#e8e2da" },
      dot = { "#2e3038", "#f0f0ee", "#ffffff", "#ffffff" },
      black = { "#0e0c10", "#1c1a1e", "#28262a", "#363238" },
      wing = { "#2e2018", "#6a4a34", "#805c42", "#967052" },
      flight = { "#1e1612", "#3e3028", "#4e3e34", "#604e42" },
      tail = { "#1e1612", "#3e3028", "#4e3e34", "#604e42" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      local u, v = G.hl(x, y)
      if part == "wing" then
        local z, wu, wv = G.wz(x, y)
        if wu > -3.2 and wv > -0.9 and wv < 1.2 then -- couvertures noires ponctuees
          if ix % 2 == 0 and (wv < 0 or wv > 1.0) then return "dot" end
          return "black"
        end
        if z == "flight" and ix % 2 == 0 then return "wing" end
        if wv <= -0.9 and ix % 3 == 0 then return "stripe" end
        return nil
      end
      if part == "head" then
        if v > 1.3 and u > 0.2 then -- gorge pointillee
          return ((ix + iy) % 2 == 0) and "black" or "dot"
        end
        return "grey"
      end
      if part ~= "body" then return nil end
      local s, t = G.bl(x, y)
      if t > -0.2 then
        if s < 2.4 then
          if s < -4.4 then return "pale" end
          return ((ix + iy) % 3 == 0) and "pale" or "rufous"
        end
        return "grey"
      end
      if u > -2.2 or v < 2.4 then return "grey" end
      if ix % 3 == 0 then return "stripe" end
      return nil
    end,
    beak = { rows = { "aab", "cb." }, dy = 0, map = { a = "#4a4048", b = "#1e1a20", c = "#f4c430" } },
    legs = { xs = { -1, 1 }, c = { "#b0685a", "#8e5046" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#2c100c" } },
  }
end
