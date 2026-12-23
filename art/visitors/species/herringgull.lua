-- Goeland argente (Larus argentatus), adulte nuptial : grand et trapu ; tete,
-- cou, dessous et queue blancs ; manteau gris clair ; pointe des ailes noire a
-- taches blanches ; gros bec jaune a point rouge (gonys) ; oeil jaune pale a
-- cercle orange ; pattes ROSES.
return function(B)
  local floor = math.floor
  return {
    name = "Goeland argente", poses = B.POSES_WIDE,
    geo = {
      body = { 10.2, 13.8, 6.8, 4.3, -12 },
      head = { 15.6, 7.4, 3.5, 3.2 },
      neck = 4.4,
      tail = { -5.0, 1.0, -4, 3.6, 1.5, 1.4 },
      wing = { -0.8, -0.8, 5.4, 2.7, -8, -8.6, 1.0, 0.9 },
      open = { 1, -2.2, 11, 2.4 }, openUp = 134,
    },
    ramps = {
      back = { "#4a5262", "#8e9aac", "#a6b2c2", "#bcc6d4", "#ced6e0" },
      white = { "#5a6072", "#c6ccd8", "#e6e9f0", "#f8f9fc", "#ffffff" },
      wing = { "#4a5262", "#8491a5", "#9aa8ba", "#aebaca" },
      flight = { "#4a5262", "#8492a6", "#9aa7b8", "#b0bbca" },
      black = { "#0e0c12", "#16141a", "#201e26", "#2c2a34" },
      spot = { "#0e0c12", "#e6e9f0", "#f8f9fc", "#ffffff" },
      tail = { "#5a6072", "#d0d5df", "#e6e9f0", "#f8f9fc" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if u < -5.6 then
          return (floor(x) == floor(G.wtx) + 1) and "spot" or "black"
        end
        if u < -4.4 and v > -0.6 then return "white" end -- croissant des tertiaires
        if z == "flight" and v > 1.5 then return "white" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.95 then return "spot" end
        if a > 0.70 then return "black" end
        if p < -1.4 then return "white" end
        return nil
      end
      if part == "head" then return "white" end
      if part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if t < -1.0 and s < 1.5 and v > 3.0 then return nil end
      return "white"
    end,
    beak = { rows = { "aaa.", "abra" }, dy = 0, map = { a = "#f6c52e", b = "#dca020", r = "#dc2c1e" } },
    legs = { xs = { -1, 2 }, c = { "#e89aa2", "#d27e8a" }, toes = 2 },
    eye = { dx = 0.4, dy = -1.2, rows = { "gg", "yE" }, map = { g = "#8a8488", y = "#f0c848", E = "#141018" } },
  }
end
