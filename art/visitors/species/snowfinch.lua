-- Niverolle alpine (Montifringilla nivalis), male nuptial : gros passereau
-- allonge ; tete GRISE ; petite bavette noire ; dos brun ; dessous blanc
-- creme ; tres grande plage BLANCHE a l'aile, pointe noire ; queue blanche a
-- centre noir ; bec conique noir ; pattes noires.
return function(B)
  return {
    name = "Niverolle alpine", poses = B.POSES_WIDE,
    geo = {
      body = { 11.0, 15.2, 6.4, 4.2, -12 },
      head = { 16.0, 10.2, 3.6 },
      neck = 3.2,
      tail = { -4.8, 0.6, -6, 5.8, 1.5, 1.7 },
      wing = { -1.2, -0.7, 5.2, 2.5, -8, -7.4, 1.4, 1.0 },
      open = { 1, -2.4, 10, 2.5 }, openUp = 126,
    },
    ramps = {
      back = { "#33221a", "#7a5840", "#92704f", "#a88664", "#ba9a7a" },
      grey = { "#343842", "#7e8694", "#98a0ae", "#b0b7c3", "#c6ccd6" },
      black = { "#0e0c12", "#18161c", "#242228", "#322f38" },
      cream = { "#54505a", "#cfcac4", "#e8e4de", "#f8f5f0", "#ffffff" },
      white = { "#54586a", "#d8dce6", "#f0f2f6", "#ffffff" },
      wing = { "#33221a", "#7a5840", "#92704f", "#a88664" },
      flight = { "#0e0c12", "#18161c", "#242228", "#322f38" },
      tail = { "#54586a", "#d8dce6", "#f0f2f6", "#ffffff" },
    },
    mat = function(part, x, y, G)
      local u, v = G.hl(x, y)
      if part == "wing" then
        local z, wu, wv = G.wz(x, y)
        if wu < -4.4 then return "flight" end
        if wv > -0.7 then return "white" end
        return "wing"
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.74 then return "flight" end
        if a < 0.2 and p > 0 then return "wing" end
        return "white"
      end
      if part == "tail" then
        local tu, tv = G.tl(x, y)
        if tv < -0.4 or tu > 5.0 then return "black" end
        return nil
      end
      if part == "head" then
        if v > 1.7 and u > 0.8 then return "black" end -- bavette
        return "grey"
      end
      if part ~= "body" then return nil end
      local s, t = G.bl(x, y)
      if v < 4.0 and u > 0.4 then return "black" end
      if u < -1 and v < 2.6 then return "grey" end
      if t > -0.6 then return "cream" end
      return nil
    end,
    beak = { rows = { "a.", "bb" }, dy = 0, map = { a = "#3a3640", b = "#18161c" } },
    legs = { xs = { -1, 1 }, c = { "#2a2428", "#1a161a" } },
    eye = { dx = 0.2, dy = -1.2, map = { H = "#ffffff", E = "#0a0608" } },
  }
end
