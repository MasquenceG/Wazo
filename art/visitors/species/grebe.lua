-- Grebe castagneux (Tachybaptus ruficollis), plumage nuptial : petite boule
-- qui flotte, l'arriere duveteux releve et pale ; calotte, nuque et dos brun
-- noir ; joues, gorge et devant du cou chatain roux ; tache jaune-vert vif a
-- la commissure du bec ; bec court sombre a pointe claire ; oeil sombre.
-- Sur l'eau, le bas du corps est coupe par la ligne d'eau (pas de pattes) ;
-- en l'air, ses pieds lobes vert olive pendent.
return function(B)
  local floor = math.floor
  local CUT = 20 -- lignes >= CUT : sous l'eau
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1, tail = 8 }, -- il se laisse bercer
    { tag = "hop", ms = 100, oy = 1, hdy = 1, tail = 6 },
    { tag = "hop", ms = 100, oy = -4, tail = -4, wing = "lift", air = true },
    { tag = "fly", ms = 90, oy = -5, tail = -4, wing = "up", air = true },
    { tag = "fly", ms = 90, oy = -4, tail = 2, wing = "down", air = true },
  }
  return {
    name = "Grebe castagneux",
    poses = poses,
    geo = {
      body = { 10.6, 17.0, 7.4, 4.6, -6 },
      head = { 16.8, 11.0, 3.4 },
      neck = 4.4,
      tail = { -6.0, -1.4, 26, 2.6, 2.2, 1.8 },
      wing = { -1.2, -1.2, 5.0, 2.4, -6, -6.4, -0.6, 1.1 },
      open = { 0.5, -2.6, 9, 2.5 },
      tailR = 2.0,
    },
    clip = function(G, pose)
      if pose.air then return nil end
      return function(x, y) return y < CUT end
    end,
    ramps = {
      back = { "#140e0c", "#2e2220", "#3c2e2a", "#4c3c36", "#5e4c44" },
      chestnut = { "#3a140c", "#8e3a1e", "#ac4c28", "#c46434", "#d67c46" },
      rear = { "#3a2a1e", "#a08466", "#b89a7a", "#ccb090", "#dcc4a6" },
      flank = { "#140e0c", "#4a362a", "#5a4434", "#6a5240" },
      wing = { "#140e0c", "#302420", "#3e302a", "#4c3c34" },
      flight = { "#140e0c", "#281e1a", "#342824", "#42342e" },
      tail = { "#3a2a1e", "#a08466", "#b89a7a", "#ccb090" },
    },
    mat = function(part, x, y, G)
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v > -0.6 and u > -2.6 then return "chestnut" end -- joue et gorge
        return nil
      end
      if u > -2.4 and v < 5.2 and v > -0.2 then return "chestnut" end -- devant du cou
      if s < -4.4 then return "rear" end -- arriere duveteux
      if t > 0.4 then return "flank" end
      return nil
    end,
    post = function(P, G, pose)
      -- tache jaune-vert a la commissure du bec
      local row = floor(G.hy)
      local edge = 0
      for x = 23, 0, -1 do if P.C:filled(x, row) then edge = x; break end end
      P.set(edge, row + 1, "#dce84a")
      if pose.air then
        -- pieds lobes qui pendent
        local bx = floor(G.bx)
        local yb = floor(G.by + G.bry)
        P.set(bx - 2, yb + 1, "#4e5a32"); P.set(bx - 3, yb + 2, "#6e7c44"); P.set(bx - 4, yb + 2, "#6e7c44")
        P.set(bx + 1, yb + 1, "#4e5a32"); P.set(bx, yb + 2, "#6e7c44"); P.set(bx - 1, yb + 2, "#6e7c44")
      else
        -- ligne d'eau : remous clairs sur la coupe, un plus court dessous
        local x0, x1 = 99, -1
        for x = 0, 23 do if P.C:filled(x, CUT - 1) then x0 = math.min(x0, x); x1 = math.max(x1, x) end end
        for x = x0 - 2, x1 + 2 do
          if x >= 0 and x <= 23 then P.set(x, CUT, (x % 4 == 3) and "#a6e0f0" or "#c7ecf7") end
        end
        for x = x0 + 2, x1 - 2 do
          if x % 3 ~= 0 then P.set(x, CUT + 1, "#a6e0f0") end
        end
      end
    end,
    beak = { rows = { "aab", "cc." }, dy = 0, map = { a = "#2e2626", b = "#c8c0a0", c = "#1e1818" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#3a0c0c" } },
  }
end
