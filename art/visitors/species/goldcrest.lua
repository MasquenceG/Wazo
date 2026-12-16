-- Roitelet huppe (Regulus regulus) : le plus petit, une boule vert olive ;
-- bande de calotte jaune (centre orange chez le male) bordee de deux traits
-- noirs ; face unie gris-olive pale, gros oeil noir cerne de clair ; deux
-- barres alaires blanches separees d'une bande noire ; queue courte fourchue ;
-- bec fin sombre ; pattes brunes.
return function(B)
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1, tail = 6 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, tail = 8, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -3, tail = -6, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = -4, tail = -4, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, tail = 2, wing = "down", legs = "tuck" },
  }
  return {
    name = "Roitelet huppe",
    poses = poses,
    geo = {
      body = { 11.8, 16.6, 5.0, 3.9, -16 },
      head = { 15.6, 12.0, 3.5 },
      neck = 3.4,
      tail = { -3.6, 0.8, -8, 4.4, 1.1, 1.3, 0.8 },
      wing = { -0.9, -0.6, 3.8, 2.1, -12, -5.2, 1.4, 0.8 },
      open = { 1, -2.2, 7.6, 2.1 },
      barV = -0.6,
    },
    ramps = {
      back = { "#2e3a18", "#76863a", "#8e9e48", "#a8b45c", "#bcc672" },
      face = { "#3e4428", "#aab088", "#c0c69e", "#d4d8b4" },
      belly = { "#4a4a32", "#d0cca8", "#e6e2c2", "#f4f0d6" },
      yellow = { "#5a4a10", "#f0c020", "#ffd83a", "#ffe868" },
      orange = { "#5a2a10", "#f08a1c", "#ffa030", "#ffb850" },
      black = { "#121014", "#16141a", "#222026", "#2e2c34" },
      wing = { "#2e3a18", "#6a7a34", "#7e8e40", "#96a454" },
      wingbar = { "#4a4a40", "#e6e6dc", "#f8f8f0", "#ffffff" },
      wingblack = { "#121014", "#1a181e", "#24222a", "#302e36" },
      flight = { "#26301a", "#4e5a2c", "#606e36", "#748244" },
      tail = { "#26301a", "#4e5a2c", "#606e36", "#748244" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "bar" then return "wingbar" end
        if z == "flight" and v >= -0.6 + 1 and v < -0.6 + 2 and u > -2 then return "wingblack" end
        if z == "cov" and v > -1.2 then return "wingbar" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v < -2.1 then
          if u > -0.6 and u < 1.0 then return "orange" end
          return "yellow"
        end
        if v < -1.4 and u > -2.6 and u < 2.0 then return "black" end
        if u > -0.6 then return "face" end
        return nil
      end
      if t > -0.2 then return "belly" end
      return nil
    end,
    beak = { rows = { "a", "c" }, dy = 0, map = { a = "#3a3430", c = "#26201e" } },
    legs = { xs = { -1, 1 }, c = { "#9a7a5a", "#7a5e44" } },
    eye = {
      dx = 0.3, dy = -1.0,
      ring = { ".ww.", "w..w", "w..w", ".ww." },
      map = { H = "#ffffff", E = "#0c0a10", w = "#e4e6cc" },
    },
  }
end
