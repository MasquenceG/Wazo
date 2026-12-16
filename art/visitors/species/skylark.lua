-- Alouette des champs (Alauda arvensis) : brun sable strie de brun sombre,
-- courte huppe dressee sur l'arriere du crane ; sourcil chamois pale ; joue
-- brune ; poitrine chamois finement striee ; ventre blanc creme ; queue a
-- bords blancs ; bec fort court couleur corne ; pattes rosees.
return function(B)
  local floor = math.floor
  return {
    name = "Alouette des champs",
    geo = {
      body = { 11.2, 16.0, 6.4, 4.3, -10 },
      head = { 16.0, 11.2, 3.7 },
      neck = 3,
      tail = { -4.8, 0.6, -6, 6.2, 1.4, 1.6 },
      wing = { -1.2, -0.8, 5.0, 2.4, -8, -7.0, 1.0, 1.0 },
      open = { 1, -2.4, 9.5, 2.5 },
    },
    ramps = {
      back = { "#3e2a1a", "#9a7650", "#b48e62", "#c8a676", "#dcbc8c" },
      streak = { "#3e2a1a", "#4e3420", "#5c4028", "#6a4c30" },
      pale = { "#5a4630", "#e2cca4", "#f0dcb6", "#faecca" },
      cheek = { "#3e2a1a", "#8a6a48", "#a07e58", "#b4926a" },
      breast = { "#5a4630", "#d4b88c", "#e6cc9e", "#f2dcb0" },
      belly = { "#5a4e40", "#e0d8c8", "#f4eee2", "#fcf8f0" },
      wing = { "#3e2a1a", "#8e6a46", "#a8825a", "#be9a6e" },
      wingbar = { "#3e2a1a", "#cdb084", "#e2c89a", "#f0d8ac" },
      flight = { "#3e2a1a", "#5e4430", "#74563c", "#8a6a4a" },
      tail = { "#3e2a1a", "#5a4230", "#6e523c", "#84664a" },
      tailw = { "#5a4e40", "#e6e0d4", "#f6f2ea", "#ffffff" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "tail" then
        local u, v = G.tl(x, y)
        if v > 0.6 and u > 1.5 then return "tailw" end
        return nil
      end
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if (z == "cov" or z == "flight") and (ix + iy * 2) % 4 == 0 then return "streak" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v >= -1.6 and v < -0.7 and u > -2.6 then return "pale" end -- sourcil
        if v > 1.6 and u > 0.6 then return "pale" end -- gorge
        if v >= -0.7 and v < 1.9 and u < 0.2 and u > -2.8 then return "cheek" end
        if v < -1.6 and (ix + iy) % 3 == 0 then return "streak" end
        if v >= -0.7 and u >= 0.2 then return "pale" end
        return nil
      end
      if t > 1.4 and s < 2.4 then return "belly" end
      if t > -0.3 then
        if v > 2.6 and v < 6.4 and (ix * 2 + iy) % 3 == 0 then return "streak" end
        return "breast"
      end
      if (ix * 3 + iy * 2) % 5 == 0 then return "streak" end
      return nil
    end,
    post = function(P, G, pose)
      -- huppe : 2 a 3 plumes dressees a l'arriere du crane
      local cx = math.floor(G.hx - 1)
      local top = P.top(cx) or math.floor(G.hy - 3)
      local d, m, l = "#5c4028", "#9a7650", "#b48e62"
      P.set(cx, top - 1, m); P.set(cx - 1, top - 1, d); P.set(cx - 1, top - 2, d)
      P.set(cx + 1, top - 1, "#3e2a1a"); P.set(cx, top - 2, "#3e2a1a"); P.set(cx - 2, top - 2, "#3e2a1a")
      P.set(cx - 1, top - 3, "#3e2a1a"); P.set(cx - 2, top - 1, "#3e2a1a")
    end,
    beak = { rows = { "aab", "cc." }, dy = 0, map = { a = "#c8ac8c", b = "#a88c6e", c = "#8a6e54" } },
    legs = { xs = { -1, 1 }, c = { "#c89a84", "#a87c68" }, backToe = true },
    eye = { dx = 0.5, dy = -1.2, map = { H = "#ffffff", E = "#1a1014" } },
  }
end
