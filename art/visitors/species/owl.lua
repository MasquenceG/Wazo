-- Chouette hulotte (Strix aluco), vue de face : grosse tete ronde sans
-- aigrettes, fondue dans le corps ; plumage brun roux vermicule ; disque
-- facial gris-chamois en deux lobes, cercle d'un liseré brun sombre ; grands
-- yeux noirs ; « sourcils » pales en V entre les yeux ; petit bec crochu
-- jaune pale ; poitrine chamois striee de brun ; ailes repliees sur les
-- cotes, rangee de taches blanches aux scapulaires ; doigts emplumes pales.
return function(B)
  local floor, abs = math.floor, math.abs
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, look = 1 }, -- elle tourne un peu la tete
    { tag = "hop", ms = 100, oy = 1, sq = 1 },
    { tag = "hop", ms = 100, oy = -3, wing = "lift" },
    { tag = "fly", ms = 90, oy = -3, wing = "up" },
    { tag = "fly", ms = 90, oy = -2, wing = "down" },
  }
  local function face(G) return 12 + (G.pose.look or 0), 9.8 + (G.pose.oy or 0) end
  local S
  S = {
    name = "Chouette hulotte",
    poses = poses,
    geo = { -- non utilise par la vue de face (volumes dans build)
      body = { 12, 15, 6, 5, 0 }, head = { 12, 9, 6 }, tail = { 0, 0, 0, 1, 1, 1 },
      wing = { 0, 0, 3, 2, 0, 0, 0, 1 },
    },
    tones = { 0.0, 0.40, 0.80 },
    ramps = {
      back = { "#2e1a10", "#7a4a2a", "#965c34", "#ae7444", "#c48a58" },
      streak = { "#2e1a10", "#4a2a18", "#5a3420", "#6a3e26" },
      disc = { "#4a3628", "#b89a7c", "#cdb090", "#dcc4a6", "#ead6bc" },
      rim = { "#2e1a10", "#4a2c1a", "#583420", "#643c24" },
      breast = { "#4a3020", "#c09a72", "#d2ae86", "#e0c09a", "#ecd2ae" },
      wing = { "#2e1a10", "#6a3e22", "#82502c", "#986238" },
      spot = { "#4a3628", "#e0d0b8", "#f0e4d0", "#faf2e4" },
    },
    build = function(C, G, pose)
      local oy = pose.oy or 0
      local sq = pose.sq or 0
      local fHead = function(x, y) return B.sdEllipse(x, y, 12, 9.8 + oy + sq * 0.5, 6.3, 5.4 - sq * 0.3) end
      local fBody = function(x, y) return B.sdEllipse(x, y, 12, 15.8 + oy + sq * 0.5, 6.7 + sq * 0.6, 5.8 - sq * 0.5) end
      local fMass = function(x, y) return B.smin(fHead(x, y), fBody(x, y), 3) end
      local open = pose.wing == "up" or pose.wing == "down"
      if open then
        local up = pose.wing == "up"
        for _, s in ipairs({ -1, 1 }) do
          local f = function(x, y)
            return B.sdEllipse(x, y, 12 + s * 7.6, (up and 10.0 or 16.4) + oy, 4.8, 2.5, s * (up and -0.62 or 0.5))
          end
          C:part(S, G, "open", f, 2, "wing", { grp = "wing" .. s })
        end
      end
      C:part(S, G, "body", fMass, 4.2, "back", { head = fHead, headR = 3.6, grp = "mass" })
      if not open then
        local lift = (pose.wing == "lift") and 1 or 0
        for _, s in ipairs({ -1, 1 }) do
          local f = function(x, y)
            return B.sdEllipse(x, y, 12 + s * (5.5 + lift), 15.6 + oy - lift, 2.3, 5.0, s * (-0.12 - lift * 0.3))
          end
          C:part(S, G, "wing", f, 2, "wing", { grp = "wing", line = true })
        end
      end
    end,
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      local fx, fy = face(G)
      local oy = G.pose.oy or 0
      if part == "wing" or part == "open" then
        if part == "wing" and abs(y - (11.6 + oy)) < 0.8 and ix % 2 == 0 then return "spot" end
        if part == "open" and (ix + iy) % 3 == 0 then return "spot" end
        return nil
      end
      -- disque facial en deux lobes autour des yeux, cercle sombre
      local q = math.min(((x - (fx - 2.8)) / 3.1) ^ 2 + ((y - fy) / 2.9) ^ 2,
                         ((x - (fx + 2.8)) / 3.1) ^ 2 + ((y - fy) / 2.9) ^ 2)
      if q <= 1 then return "disc" end
      if q <= 1.5 and y < fy + 3.2 then return "rim" end
      -- poitrine striee
      if y > 13.2 + oy and abs(x - 12) < 5.2 then
        if ix % 3 == 1 and iy % 2 == 0 then return "streak" end
        return "breast"
      end
      if (ix * 3 + iy * 2) % 7 == 0 then return "streak" end
      return nil
    end,
    post = function(P, G, pose)
      local fx, fy = face(G)
      local oy = pose.oy or 0
      local ex, ey = floor(fx) - 4, floor(fy) - 1
      -- grands yeux noirs
      P.stamp(ex, ey, { "HE", "EE" }, { H = "#ffffff", E = "#0c0808" })
      P.stamp(ex + 6, ey, { "HE", "EE" }, { H = "#ffffff", E = "#0c0808" })
      -- sourcils pales en V et bec crochu
      P.stamp(floor(fx) - 2, ey - 2, { "a..a", ".aa." }, { a = "#ecdcc4" })
      P.stamp(floor(fx) - 1, ey + 1, { "ab", "cd" }, { a = "#f0e0a8", b = "#d8c48a", c = "#b8a26a", d = "#8a7448" })
      -- doigts emplumes
      local fyb = (oy < 0) and (19 + oy) or 21
      for _, x0 in ipairs({ 8, 13 }) do
        P.stamp(x0, fyb, { "pp.", "pqp" }, { p = "#e6d6b8", q = "#2e1a10" })
      end
    end,
  }
  return S
end
