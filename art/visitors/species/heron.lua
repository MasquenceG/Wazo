-- Heron cendre (Ardea cinerea), adulte : tres grand ; dessus gris cendre ;
-- tete blanche a large sourcil noir prolonge par une fine aigrette ; cou
-- blanc-gris raye de noir devant, replie en S ; epaulette noire ; dessous
-- clair ; fort bec en poignard jaune orange ; longues pattes brunatres. En
-- vol, cou rentre, remiges noires, pattes tendues derriere.
return function(B)
  local floor = math.floor
  local flyGeo = {
    body = { 11.4, 13.6, 5.6, 3.1, -6 },
    head = { 15.4, 10.8, 2.4, 2.0 },
    neck = 2.8,
    neckPts = { { 14.4, 14.2, 2.2, 0 }, { 13.8, 11.6, 1.8, 1 } },
    tail = { -4.6, 0.2, 0, 2.2, 1.5, 1.4 },
    wing = { -1, 0, 4, 2, 0, -6, 0, 1 },
    open = { 0.4, -1.6, 11.5, 3.0 },
  }
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -2, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = 0, wing = "up", legs = "trail", geo = flyGeo },
    { tag = "fly", ms = 90, oy = -1, wing = "down", legs = "trail", geo = flyGeo },
  }
  return {
    name = "Heron cendre",
    poses = poses,
    geo = {
      body = { 8.4, 12.2, 6.2, 3.6, -24 },
      head = { 14.2, 4.0, 2.6, 2.1 },
      neck = 1.6,
      neckPts = { { 11.6, 11.2, 2.3, 0 }, { 14.6, 9.6, 1.5, 0.1 }, { 13.8, 7.6, 1.3, 0.4 }, { 12.4, 5.8, 1.3, 0.8 }, { 13.2, 4.2, 1.6, 1 } },
      tail = { -4.8, 2.0, -28, 2.8, 1.6, 1.4 },
      wing = { -0.8, -0.2, 5.2, 2.6, -26, -6.0, 3.2, 1.1 },
      open = { 0.4, -1.6, 11, 2.8 },
    },
    ramps = {
      back = { "#2e3440", "#76839a", "#8f9cb0", "#a7b3c5", "#bec8d6" },
      pale = { "#4e5462", "#b4bac6", "#d2d6de", "#e8ebf0", "#f8f9fb" },
      white = { "#4e5462", "#d0d4dc", "#eceef2", "#fbfcfd", "#ffffff" },
      black = { "#0e0c14", "#18161e", "#22202a", "#2e2c38" },
      wing = { "#2e3440", "#74819a", "#8c99ae", "#a4b0c3" },
      flight = { "#1a1c26", "#2c303e", "#3a3f50", "#4a5064" },
      tail = { "#2e3440", "#66738a", "#7c899f", "#93a0b4" },
    },
    mat = function(part, x, y, G)
      local u, v = G.hl(x, y)
      if part == "wing" then
        local z, wu, wv = G.wz(x, y)
        if wu > 3.4 then return "black" end -- epaulette
        if z == "tip" or (z == "flight" and wu < -3) then return "flight" end
        return "wing"
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.6 or p < -1.0 then return "flight" end
        return "wing"
      end
      if part == "head" then
        if v < 0.2 and v > -1.1 and u < 0.9 then return "black" end -- sourcil
        return "white"
      end
      if part ~= "body" then return nil end
      if G.fNeck(x, y) < 0.2 then return "pale" end
      local s, t = G.bl(x, y)
      if t > 0.6 then return "pale" end
      return nil
    end,
    post = function(P, G, pose)
      local hx, hy = floor(G.hx), floor(G.hy)
      if not pose.geo then
        -- aigrette noire
        for q = 0, 3 do P.set(hx - 3 - q, hy + (q + 1) // 2, "#18161e") end
        -- raies noires du devant du cou
        for _, q in ipairs({ { 14, 8 }, { 15, 10 }, { 14, 12 } }) do
          P.set(q[1], q[2] + (pose.oy or 0), "#3a3a48")
        end
      end
    end,
    beak = { rows = { "aaaaab", "cccc.." }, dy = 0, map = { a = "#f0a030", b = "#d88a28", c = "#d07820" } },
    legs = { xs = { 0, 2 }, c = { "#8a7450", "#6e5a3e" }, trail = 4 },
    eye = { dx = 0.8, dy = -0.8, rows = { "yE" }, map = { y = "#f6d640", E = "#0c0a10" } },
  }
end
