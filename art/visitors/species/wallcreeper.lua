-- Tichodrome echelette (Tichodroma muraria), male nuptial : petit grimpeur
-- gris cendre ; gorge et poitrine noires ; couvertures ROUGE CARMIN ; remiges
-- noires a gros points blancs, ailes larges et rondes en vol ; queue courte
-- noire a bout clair ; long bec noir tres fin et arque ; pattes noires. Il
-- entrouvre sans cesse les ailes.
return function(B)
  local floor = math.floor
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1, wing = "lift" }, -- battement d'aile caracteristique
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = -6, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -2, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, wing = "down", legs = "tuck" },
  }
  return {
    name = "Tichodrome echelette",
    poses = poses,
    geo = {
      body = { 9.4, 15.4, 5.6, 3.8, -20 },
      head = { 13.8, 10.4, 3.1, 2.9 },
      neck = 3.0,
      tail = { -4.2, 1.2, -16, 3.0, 1.4, 1.5 },
      wing = { -1.0, -0.4, 5.0, 2.6, -16, -5.8, 2.2, 1.2 },
      open = { 0.8, -2.0, 10, 3.4 },
      openUp = 118,
    },
    ramps = {
      back = { "#30323c", "#7c808e", "#959aa7", "#adb2bd", "#c2c6cf" },
      black = { "#0a080c", "#18161c", "#242229", "#312f38" },
      belly = { "#26262e", "#5a5c68", "#6c6e7a", "#7e808c" },
      red = { "#4e0a1e", "#b01638", "#d0244a", "#e84866" },
      dot = { "#26262e", "#e4e4e8", "#f8f8fa", "#ffffff" },
      wing = { "#4e0a1e", "#b01638", "#d0244a", "#e84866" },
      flight = { "#0a080c", "#18161c", "#242229", "#312f38" },
      tail = { "#0a080c", "#18161c", "#242229", "#312f38" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, wu, wv = G.wz(x, y)
        if wv < -1.4 then return "back" end
        if wu < -2.6 or wv > 1.2 then return "flight" end
        return "red"
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.56 and a < 0.92 and p < 0.6 and p > -1.8 and (floor(a * 10) % 2 == 0) then return "dot" end
        if a < 0.62 and p > -1.2 then return "red" end
        return "flight"
      end
      if part == "tail" then
        local u = G.tl(x, y)
        if u > 2.1 then return "dot" end
        return nil
      end
      local u, v = G.hl(x, y)
      if part == "head" then
        if v > 0.6 and u > -0.8 then return "black" end
        return nil
      end
      if part ~= "body" then return nil end
      local s, t = G.bl(x, y)
      if u > -1.8 and v < 5.0 then return "black" end
      if t > 0.4 then return "belly" end
      return nil
    end,
    beak = { rows = { "aaaa..", "....aa" }, dy = 0, map = { a = "#1a161c" } },
    legs = { xs = { -1, 1 }, c = { "#1e1a20", "#121014" }, toes = 1, backToe = true },
    eye = { dx = 0.2, dy = -1.2, map = { H = "#ffffff", E = "#0a080c" } },
  }
end
