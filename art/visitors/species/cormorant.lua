-- Grand cormoran (Phalacrocorax carbo), adulte : grand oiseau noir, dresse ;
-- dos et ailes a reflets bronze, plumes liserees de noir (ecailles) ; cou long
-- et epais a reflets bleus ; menton et joue blancs, peau jaune a la base du
-- bec ; bec gris fort et CROCHU ; longue queue raide ; courtes pattes noires
-- palmees. Ailes repliees au repos.
return function(B)
  local floor = math.floor
  local flyGeo = {
    body = { 9.4, 13.6, 5.6, 2.9, -4 },
    head = { 16.0, 10.6, 2.4, 2.0 },
    neck = 2.4,
    neckPts = { { 13.2, 12.8, 2.2, 0 }, { 15.6, 10.9, 1.7, 1 } },
    tail = { -5.0, 0.2, 2, 4.4, 1.5, 1.6 },
    wing = { -1, 0, 4, 2, 0, -6, 0, 1 },
    open = { 0.6, -1.4, 10.5, 2.5 },
  }
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -2, tail = 6, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = 0, wing = "up", legs = "none", geo = flyGeo },
    { tag = "fly", ms = 90, oy = -1, wing = "down", legs = "none", geo = flyGeo },
  }
  return {
    name = "Grand cormoran",
    poses = poses,
    geo = {
      body = { 9.8, 15.2, 6.4, 4.0, -46 },
      head = { 14.6, 4.6, 2.6, 2.05 },
      neck = 3.0,
      neckPts = { { 12.4, 11.2, 2.8, 0 }, { 13.6, 8.4, 2.0, 0.4 }, { 14.0, 5.4, 1.8, 1 } },
      tail = { -3.4, 3.2, -42, 5.4, 2.0, 1.4 },
      wing = { -1.4, -0.4, 5.0, 2.5, -48, -4.6, 4.2, 1.1 },
      open = { 0.6, -2.0, 10, 2.5 },
    },
    ramps = {
      back = { "#08080c", "#14161e", "#1e222e", "#2a3040", "#3c465c" },
      white = { "#3a3a42", "#d6d6d2", "#eeeeea", "#ffffff" },
      wing = { "#08080c", "#2e261e", "#443829", "#5a4a36" },
      edge = { "#08080c", "#16120e", "#201a14", "#2a221a" },
      flight = { "#08080c", "#14120f", "#1e1b18", "#2a2622" },
      tail = { "#08080c", "#121116", "#1a1920", "#24232c" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "cov" or z == "bar" then
          if (ix + iy * 2) % 4 == 0 and iy % 2 == 0 then return "edge" end
          return "wing"
        end
        return nil
      end
      if part == "head" then
        local u, v = G.hl(x, y)
        if v > 0.2 and u > -1.2 then return "white" end
        return nil
      end
      return nil
    end,
    post = function(P, G)
      local row, edge = floor(G.hy), 0
      for x = 23, 0, -1 do if P.C:filled(x, row) then edge = x; break end end
      P.set(edge, row, "#f0b428"); P.set(edge - 1, row + 1, "#f0b428")
    end,
    beak = { rows = { "aaaab", "ccc.b" }, dy = -1, map = { a = "#a8acb0", b = "#5a5c62", c = "#7c8088" } },
    legs = { xs = { 0, 2 }, c = { "#1a181e", "#0e0c12" }, toes = 2 },
    eye = { dx = 0.2, dy = -1.2, rows = { "E" }, map = { E = "#2ec08a" } },
  }
end
