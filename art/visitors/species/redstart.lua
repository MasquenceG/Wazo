-- Rougequeue noir (Phoenicurus ochruros), male : gris suie ; face, gorge et
-- poitrine noires ; calotte et dos gris sombre ; tache blanche sur l'aile
-- (liserés des remiges) ; queue et croupion orange-roux (plumes centrales
-- sombres) qu'il fait sans cesse frissonner ; bas-ventre gris pale ; bec fin
-- noir ; pattes noires.
return function(B)
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1, tail = 10 }, -- la queue frissonne
    { tag = "hop", ms = 100, oy = 1, hdy = 1, tail = 8, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = -6, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -4, tail = -4, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, tail = 2, wing = "down", legs = "tuck" },
  }
  return {
    name = "Rougequeue noir",
    poses = poses,
    geo = {
      body = { 11.4, 15.4, 5.9, 4.4, -18 },
      head = { 15.8, 10.2, 3.7 },
      neck = 3,
      tail = { -4.4, 1.0, -12, 6.6, 1.4, 1.7 },
      wing = { -1.0, -0.8, 4.6, 2.3, -14, -6.4, 1.8, 0.9 },
      open = { 1, -2.4, 9, 2.4 },
    },
    ramps = {
      back = { "#16141a", "#3a3a42", "#4a4a54", "#5c5c66", "#6e6e7a" },
      black = { "#0c0a0e", "#141216", "#1c1a20", "#26242a", "#34323a" },
      belly = { "#2a2a30", "#7a7a84", "#92929c", "#a8a8b0" },
      wing = { "#0c0a0e", "#26242a", "#323038", "#403e46" },
      white = { "#3a3a42", "#d0d0d6", "#eeeef2", "#ffffff" },
      flight = { "#0c0a0e", "#1e1c22", "#28262c", "#343238" },
      tail = { "#4a1c0c", "#c0501e", "#de6a2a", "#f0863c", "#faa258" },
      tailc = { "#2a120a", "#4a2416", "#5e2e1c", "#723822" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "flight" and v > -0.4 and u > -3.0 then return "white" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if p < 0 and a > 0.25 and a < 0.6 then return "white" end
        return nil
      end
      if part == "tail" then
        local u, v = G.tl(x, y)
        if v < -0.7 and u > 1 then return "tailc" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v < -1.3 then return nil end
        if u > -1.6 then return "black" end
        return nil
      end
      if s < -4.3 then return "tail" end -- croupion roux
      if t > 1.6 and s < 0.4 then return "belly" end
      if t > -0.6 then return "black" end
      return nil
    end,
    beak = { rows = { "ab", "c." }, dy = 0, map = { a = "#26242a", b = "#16141a", c = "#100e12" } },
    legs = { xs = { -1, 1 }, c = { "#1e1c22", "#141216" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#060408" } },
  }
end
