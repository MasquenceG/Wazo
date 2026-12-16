-- Etourneau sansonnet (Sturnus vulgaris) : silhouette droite, tete plate,
-- queue courte ; noir lustre a reflets violets (tete, gorge) et verts (dos,
-- flancs) ; petites taches chamois et blanches (dos, flancs, bas-ventre) ;
-- ailes brun-noir lisere de chamois ; long bec pointu jaune (printemps) ;
-- pattes rouge rosatre.
return function(B)
  local floor = math.floor
  return {
    name = "Etourneau sansonnet",
    geo = {
      body = { 11, 15.2, 6.4, 4.6, -18 },
      head = { 15.8, 9.8, 3.8, 3.4 },
      neck = 3.2,
      tail = { -4.8, 1.2, -14, 4.4, 1.4, 1.5 },
      wing = { -1.2, -0.9, 5.0, 2.5, -14, -6.6, 1.6, 1.0 },
      open = { 1, -2.5, 9.5, 2.5 },
    },
    tones = { 0.0, 0.42, 0.80 },
    ramps = {
      back = { "#0a080c", "#16141c", "#201e28", "#2a2836", "#3a3a4e" },
      purple = { "#0a080c", "#2a1a34", "#3a2448", "#4c305c", "#6a4482" },
      green = { "#0a080c", "#16282a", "#1e3a36", "#284c42", "#36644e" },
      spot = { "#3a2e22", "#c8a874", "#e0c894", "#f2e2b8", "#ffffff" },
      wing = { "#0a080c", "#1e1a20", "#2a252c", "#383038" },
      flight = { "#0a080c", "#1a161c", "#241f26", "#302a32" },
      edge = { "#3a2e22", "#7a5e3e", "#94744e", "#ac8a5e" },
      tail = { "#0a080c", "#1a161c", "#241f26", "#302a32" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if (z == "flight" or z == "tip") and (ix % 2 == 0) and v > 0.6 then return "edge" end
        if z == "cov" and (ix + iy) % 3 == 0 then return "edge" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v > 0.4 then return "purple" end
        return nil
      end
      -- taches claires eparses sur le bas du corps
      if t > 0.6 and (ix * 3 + iy * 5) % 7 == 0 then return "spot" end
      if t < -0.4 and (ix * 5 + iy * 3) % 9 == 0 then return "spot" end
      if v < 5 and u > -2 then return "purple" end
      if t > 0.4 then return "green" end
      return nil
    end,
    beak = { rows = { "aaab", "cc.." }, dy = 0, map = { a = "#ffd84a", b = "#f0b830", c = "#d89a24" } },
    legs = { xs = { -1, 1 }, c = { "#c47468", "#a05a50" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#060408" } },
  }
end
