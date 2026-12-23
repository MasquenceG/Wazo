-- Huitrier pie (Haematopus ostralegus), nuptial : gros limicole trapu ; tete,
-- poitrine et dessus noirs ; dessous blanc, le blanc remonte devant l'aile ;
-- large barre alaire blanche en vol ; croupion blanc, bout de queue noir ;
-- long bec droit orange-rouge ; oeil rouge ; pattes roses robustes.
return function(B)
  return {
    name = "Huitrier pie", poses = B.POSES_WIDE,
    geo = {
      body = { 8.8, 14.2, 6.4, 4.2, -10 },
      head = { 13.6, 8.8, 3.3 },
      neck = 3.6,
      tail = { -4.8, 0.4, -4, 3.4, 1.4, 1.3 },
      wing = { -1.0, -1.1, 5.2, 2.4, -8, -7.0, 1.0, 1.0 },
      open = { 1, -2.4, 10, 2.5 }, openUp = 126,
    },
    ramps = {
      back = { "#0e0c12", "#1c1a22", "#282630", "#363440", "#484654" },
      white = { "#4c505e", "#ccd0da", "#e8ebf0", "#f8f9fb", "#ffffff" },
      wing = { "#0e0c12", "#1a1820", "#26242e", "#34323e" },
      flight = { "#0e0c12", "#18161c", "#222028", "#2e2c36" },
      tail = { "#0e0c12", "#18161c", "#222028", "#2e2c36" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if v > 1.0 and u > -3.8 and u < 3.4 then return "white" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if p < 0.1 and p > -1.7 and a > 0.12 and a < 0.86 then return "white" end
        return nil
      end
      if part == "tail" then
        local u = G.tl(x, y)
        if u < 1.4 then return "white" end
        return nil
      end
      if part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if v < 6.0 and u > -3.4 and t < 1.6 then return nil end -- plastron noir net
      if t > -0.4 and (t > 0.8 or u < -3.4) then return "white" end
      return nil
    end,
    beak = { rows = { "aaaab.", "ccccdd" }, dy = 0, map = { a = "#ff7a34", b = "#f8a04a", c = "#e0481e", d = "#f08a3a" } },
    legs = { xs = { -1, 2 }, c = { "#eca2a4", "#d08088" }, toes = 1 },
    eye = { dx = 0.4, dy = -1.2, rows = { "rr", "rE" }, map = { r = "#f0361e", E = "#0a0608" } },
  }
end
