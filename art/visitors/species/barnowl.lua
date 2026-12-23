-- Effraie des clochers (Tyto alba alba), vue de face : silhouette elancee,
-- grosse tete ; disque facial blanc en COEUR, cercle d'un fin lisere roux ;
-- yeux NOIRS assez petits ; bec pale au creux du coeur ; dessus dore et gris
-- perle, piquete ; dessous blanc a rares points ; longues pattes blanches.
return function(B)
  local floor, abs = math.floor, math.abs
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, look = 1 },
    { tag = "hop", ms = 100, oy = 1, sq = 1 },
    { tag = "hop", ms = 100, oy = -3, wing = "lift" },
    { tag = "fly", ms = 90, oy = -2, wing = "up" },
    { tag = "fly", ms = 90, oy = -2, wing = "down" },
  }
  local function face(G) return 12 + (G.pose.look or 0), 7.6 + (G.pose.oy or 0) + (G.pose.sq or 0) * 0.5 end
  return {
    name = "Effraie des clochers",
    poses = poses,
    geo = { -- non utilise par la vue de face (volumes dans build)
      body = { 12, 15, 6, 5, 0 }, head = { 12, 8, 6 }, tail = { 0, 0, 0, 1, 1, 1 },
      wing = { 0, 0, 3, 2, 0, 0, 0, 1 },
    },
    tones = { 0.0, 0.40, 0.80 },
    ramps = {
      back = { "#4a2e16", "#b87e3a", "#d09a52", "#e2b26c", "#eec688" },
      grey = { "#4a3a34", "#8c8a90", "#a4a2a8", "#bab8be" },
      disc = { "#5a4a48", "#d6d2d0", "#eeecea", "#fcfbfa", "#ffffff" },
      rim = { "#4a2e16", "#9a5e26", "#b0702e", "#c4843e" },
      breast = { "#4c4e60", "#d2d2d8", "#ececf0", "#fafafc", "#ffffff" },
      dot = { "#4c4e60", "#8a7460", "#9a8470", "#aa9480" },
      wing = { "#4a2e16", "#b0762e", "#c89048", "#dcaa62" },
    },
    build = function(C, G, pose)
      local oy, sq = pose.oy or 0, pose.sq or 0
      local fHead = function(x, y) return B.sdEllipse(x, y, 12, 7.6 + oy + sq * 0.5, 5.9, 5.05 - sq * 0.3) end
      local fBody = function(x, y) return B.sdEllipse(x, y, 12, 14.0 + oy + sq * 0.5, 4.9 + sq * 0.5, 5.8 - sq * 0.5) end
      local fMass = function(x, y) return B.smin(fHead(x, y), fBody(x, y), 2) end
      local open = pose.wing == "up" or pose.wing == "down"
      if open then
        local up = pose.wing == "up"
        for _, s in ipairs({ -1, 1 }) do
          local f = function(x, y)
            return B.sdEllipse(x, y, 12 + s * 7.0, (up and 9.4 or 15.2) + oy, 5.0, 2.7, s * (up and -0.62 or 0.5))
          end
          C:part(G.S, G, "open", f, 2, "wing", { grp = "wing" .. s })
        end
      end
      C:part(G.S, G, "body", fMass, 4.2, "back", { head = fHead, headR = 3.6, grp = "mass" })
      if not open then
        local lift = (pose.wing == "lift") and 1 or 0
        for _, s in ipairs({ -1, 1 }) do
          local f = function(x, y)
            return B.sdEllipse(x, y, 12 + s * (4.4 + lift), 14.0 + oy - lift, 1.5, 5.2, s * (0.14 - lift * 0.4))
          end
          C:part(G.S, G, "wing", f, 2, "wing", { grp = "wing", line = true })
        end
      end
    end,
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      local fx, fy = face(G)
      local oy = G.pose.oy or 0
      if part == "wing" or part == "open" then
        if (ix * 2 + iy * 3) % 8 == 0 then return "grey" end
        return nil
      end
      -- coeur : deux lobes en haut, pointe en bas
      local function heart(k)
        local dx, dy = abs(x - fx), y - fy
        if ((dx - 2.3) / (2.6 + k)) ^ 2 + ((dy + 0.9) / (2.9 + k)) ^ 2 <= 1 then return true end
        return dy > -1 and dy < 4.0 + k and dx < (4.0 + k - dy) * 0.98
      end
      if heart(0) then return "disc" end
      if y > 12 + oy then
        if (ix * 5 + iy * 3) % 13 == 0 then return "dot" end
        return "breast"
      end
      if (ix * 2 + iy * 3) % 8 == 0 then return "grey" end
      return nil
    end,
    post = function(P, G, pose)
      local fx, fy = face(G)
      local oy = pose.oy or 0
      local cx, ey = floor(fx), floor(fy) - 1
      P.stamp(cx - 5, ey - 3, {
        ".rrr..rrr.",
        "rwwwrrwwwr",
        "rwwwwwwwwr",
        "rwHEssHEwr",
        "rwEEssEEwr",
        "rwwwabwwwr",
        ".rwwabwwr.",
        "..rwwwwr..",
        "...rwwr...",
        "....rr....",
      }, { r = "#9a5e26", w = "#fcfbfa", s = "#e6dcd2", H = "#3a2e2e", E = "#0c0808", a = "#eccfb0", b = "#c89a78" })
      for _, x0 in ipairs({ 9, 13 }) do
        if oy < 0 then
          P.stamp(x0, 19 + oy, { "pp", "qq" }, { p = "#e8e4e0", q = "#8a7a70" })
        else
          P.stamp(x0, 20, { "pp", "pp", "qq" }, { p = "#e8e4e0", q = "#8a7a70" })
        end
      end
    end,
  }
end
