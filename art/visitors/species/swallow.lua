-- Hirondelle rustique (Hirundo rustica) : fuselee ; dessus bleu acier
-- lustre ; front et gorge rouge brique ; bande pectorale bleu sombre ;
-- dessous blanc creme ; longues ailes pointues qui depassent sur la queue ;
-- queue tres fourchue a longs filets ; bec minuscule ; pattes tres courtes.
return function(B)
  local floor = math.floor
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1, tail = 3 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, tail = 4, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = -3, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -4, tail = -2, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, tail = 2, wing = "down", legs = "tuck" },
  }
  return {
    name = "Hirondelle rustique",
    poses = poses,
    geo = {
      body = { 12.8, 16.0, 5.4, 3.6, -10 },
      head = { 17.0, 12.0, 3.3 },
      neck = 3,
      tail = { -4.0, 0.4, -6, 6.0, 1.2, 1.8, 2.6 },
      wing = { -1.2, -0.8, 4.8, 2.0, -8, -9.6, 0.2, 0.8 },
      open = { 1, -2.2, 10, 2.2 },
      openUp = 118,
    },
    ramps = {
      back = { "#0e1028", "#1e2a5c", "#28387a", "#344a96", "#4c64b4" },
      red = { "#3e1410", "#9a3424", "#b8442e", "#cc5a3e", "#de7454" },
      cream = { "#5a4e42", "#e2d2bc", "#f2e6d4", "#fcf4e8" },
      wing = { "#0a0c1e", "#18204a", "#202a5c", "#2a3670" },
      flight = { "#0a0c1e", "#141a3c", "#1a224c", "#222c5e" },
      tail = { "#0a0c1e", "#161c42", "#1e2654", "#283268" },
    },
    mat = function(part, x, y, G)
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if u > 1.8 and v < -0.2 then return "red" end -- front
        if v > 0.6 and u > -0.8 then return "red" end -- gorge
        return nil
      end
      if v < 3.4 and u > -0.8 then return "red" end
      if v < 4.8 and u > -2.4 and t < 0.6 then return nil end -- bande pectorale
      if t > -0.6 then return "cream" end
      return nil
    end,
    post = function(P, G, pose)
      -- filets de la queue : prolongent les deux pointes de la fourche
      local dx, dy = G.ttx - G.tax, G.tty - G.tay
      local len = math.sqrt(dx * dx + dy * dy)
      dx, dy = dx / len, dy / len
      local nx, ny = -dy, dx
      local c = "#161c42"
      for _, sgn in ipairs({ 1, -1 }) do
        local ox, oy = G.ttx + nx * sgn * (G.tw1 - 0.3), G.tty + ny * sgn * (G.tw1 - 0.3)
        for k = 1, 3 do
          local px_, py_ = ox + dx * k + nx * sgn * 0.25 * k, oy + dy * k + ny * sgn * 0.25 * k
          if px_ >= 0 then P.set(px_, py_, c) end
        end
      end
    end,
    beak = { rows = { "a" }, dy = 0, map = { a = "#1a1820" } },
    legs = { xs = { 0, 2 }, c = { "#3a2a2a", "#2a1e1e" } },
    eye = { dx = 0.4, dy = -1.0, map = { H = "#ffffff", E = "#060408" } },
  }
end
