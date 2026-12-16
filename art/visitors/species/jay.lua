-- Geai des chenes (Garrulus glandarius) : grand corvide ; corps beige rose
-- vineux ; calotte blanchatre striee de noir, souvent herissee ; moustache
-- noire ; gorge blanche ; oeil bleu pale ; ailes noires avec le miroir bleu
-- vif barre de noir (couvertures) et une tache blanche ; croupion et
-- sous-caudales blancs ; queue noire ; bec fort gris sombre ; pattes brun rose.
return function(B)
  local floor = math.floor
  return {
    name = "Geai des chenes",
    geo = {
      body = { 10.6, 14.8, 6.9, 5.0, -16 },
      head = { 15.8, 9.0, 4.1 },
      neck = 3.4,
      tail = { -5.0, 1.2, -12, 6.6, 1.6, 1.9 },
      wing = { -1.2, -0.8, 5.2, 2.7, -12, -7.2, 2.0, 1.1 },
      open = { 1, -2.6, 10, 2.6 },
    },
    ramps = {
      back = { "#3e2622", "#a87c6c", "#c09282", "#d4a896", "#e4bcaa" },
      crown = { "#4a4040", "#d8d0cc", "#ece6e2", "#faf6f4" },
      streak = { "#121014", "#1a181c", "#262228", "#322e34" },
      white = { "#4e4848", "#dedad6", "#f2f0ec", "#ffffff" },
      blue = { "#101a40", "#2a64c8", "#3c86ec", "#6aaaff", "#a6d0ff" },
      wing = { "#121014", "#1a181c", "#262228", "#343036" },
      flight = { "#121014", "#16141a", "#201e24", "#2c2a30" },
      tail = { "#121014", "#16141a", "#201e24", "#2c2a30" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        -- miroir bleu barre de noir, a l'avant de l'aile
        if (z == "cov" or z == "bar") and u > -0.4 then
          if ix % 2 == 0 then return "streak" end
          return "blue"
        end
        if z == "flight" and u > -1.4 and v > 0.3 then return "white" end
        if z == "cov" then return "back" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a < 0.4 and p > 0 then return (ix % 2 == 0) and "streak" or "blue" end
        if a < 0.45 and p <= 0 then return "white" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        -- moustache noire
        if v > 0.7 and v < 2.3 and u > -1.2 and u < 3.2 and math.abs((v - 1.5) - (u - 1) * 0.35) < 0.7 then return "streak" end
        if v > 1.8 and u > 0.2 then return "white" end
        if v < -1.4 then
          if (ix + iy) % 2 == 0 and u > -2.5 then return "streak" end
          return "crown"
        end
        return nil
      end
      if s < -5.0 and t < 0.8 then return "white" end -- croupion
      if t > 2.4 and s < -2.6 then return "white" end -- sous-caudales
      return nil
    end,
    post = function(P, G, pose)
      -- calotte herissee : 2 plumes au sommet de l'arriere du crane
      local cx = math.floor(G.hx - 1.5)
      local top = P.top(cx) or math.floor(G.hy - 4)
      P.set(cx, top - 1, "#d8d0cc"); P.set(cx - 1, top - 1, "#1a181c")
      P.set(cx, top - 2, "#4a4040"); P.set(cx - 1, top - 2, "#4a4040"); P.set(cx + 1, top - 1, "#4a4040")
      P.set(cx - 2, top - 1, "#4a4040")
    end,
    beak = { rows = { "aab", "ccb" }, dy = -1, map = { a = "#5a5660", b = "#3a3640", c = "#2a2630" } },
    legs = { xs = { -1, 2 }, c = { "#b08a7c", "#8c6a5e" } },
    eye = { dx = 0.6, dy = -1.4, rows = { "eE", "ee" }, map = { E = "#0c0a10", e = "#b4d4f0" } },
  }
end
