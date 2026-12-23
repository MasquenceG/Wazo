-- Tournepierre a collier (Arenaria interpres), plumage colore : petit limicole
-- ramasse, bas sur pattes ; tete blanche dessinee de noir ; plastron noir ;
-- dessous blanc pur ; dos roux vif ecaille de noir ; bec noir court, conique,
-- a peine releve ; courtes pattes ORANGE.
return function(B)
  local floor = math.floor
  return {
    name = "Tournepierre a collier",
    geo = {
      body = { 10.8, 15.6, 6.4, 3.9, -6 },
      head = { 15.8, 11.0, 3.5, 3.3 },
      neck = 3.4,
      tail = { -5.0, 0.2, 0, 3.2, 1.3, 1.2 },
      wing = { -1.2, -0.9, 5.2, 2.3, -4, -7.0, 0.6, 1.0 },
      open = { 1, -2.2, 9.5, 2.3 },
    },
    ramps = {
      back = { "#3a1a0e", "#a04a20", "#c2622c", "#da7e40", "#ea9a5a" },
      black = { "#0e0c12", "#18161c", "#24222a", "#322f38", "#403c48" },
      white = { "#4e505c", "#ccd0d8", "#e8eaee", "#f8f9fb", "#ffffff" },
      wing = { "#3a1a0e", "#a04a20", "#c2622c", "#da7e40" },
      flight = { "#14100e", "#2a2220", "#382e2a", "#463a34" },
      tail = { "#0e0c12", "#1e1a1e", "#2a262a", "#383238" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if v > 0.9 and u > -4.4 then return "flight" end
        if u < -5.4 then return "flight" end
        if (ix + iy * 2) % 4 == 0 then return "black" end
        return "wing"
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if p < 0 and p > -1.2 and a < 0.8 then return "white" end
        if a < 0.5 and p > 0 then return "wing" end
        return "flight"
      end
      if part == "tail" then
        local u = G.tl(x, y)
        if u < 1.2 then return "white" end
        return nil
      end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v > 1.4 and u > -1.6 and u < 1.6 then return "black" end -- bavette
        if u > -0.6 and u < 0.6 and v > -0.6 then return "black" end -- trait sous l'oeil
        if u > 2.2 and v > -1.4 and v < 0.4 then return "black" end -- base du bec
        if v < -1.8 and u < 0.6 and ix % 2 == 0 then return "black" end -- calotte rayee
        return "white"
      end
      if part ~= "body" then return nil end
      if u > -2.4 and v < 6.0 and t < 1.6 then return "black" end -- plastron
      if t > -0.2 then return "white" end
      if u < -1.6 and v < 2.4 then return "white" end -- nuque
      if (ix + iy * 2) % 4 == 0 then return "black" end
      return nil
    end,
    beak = { rows = { "aab", "a.." }, dy = 0, map = { a = "#1e1a22", b = "#2e2a32" } },
    legs = { xs = { -1, 1 }, c = { "#f27a24", "#d85e14" } },
    eye = { dx = -0.4, dy = -1.2, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
