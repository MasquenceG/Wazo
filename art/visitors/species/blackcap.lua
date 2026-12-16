-- Fauvette a tete noire (Sylvia atricapilla), male : fauvette fine, gris
-- olivatre dessus ; calotte noire nette, qui s'arrete au-dessus de l'oeil ;
-- joues et dessous gris pale, gorge blanchatre ; bec fin sombre ; pattes
-- gris fonce.
return function(B)
  return {
    name = "Fauvette a tete noire",
    geo = {
      body = { 11.6, 15.8, 5.9, 4.1, -14 },
      head = { 16.0, 10.8, 3.6 },
      neck = 3,
      tail = { -4.6, 0.9, -8, 6.6, 1.3, 1.5 },
      wing = { -1.1, -0.7, 4.6, 2.2, -10, -6.4, 1.4, 0.9 },
      open = { 1, -2.4, 9, 2.3 },
    },
    ramps = {
      back = { "#2e2e26", "#6c6c5e", "#828274", "#9a9a8a", "#b0b0a0" },
      cap = { "#0c0a10", "#16141a", "#201e26", "#2c2a34", "#3e3c4a" },
      face = { "#3a3a3e", "#9a9a9e", "#b0b0b4", "#c4c4c8" },
      belly = { "#4a4a4e", "#c0c0c0", "#d8d8d6", "#eaeae8", "#f6f6f4" },
      wing = { "#2e2e26", "#626254", "#76766a", "#8c8c7e" },
      flight = { "#26261e", "#4e4e44", "#5e5e52", "#707064" },
      tail = { "#26261e", "#525248", "#626256", "#747468" },
    },
    mat = function(part, x, y, G)
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v < -1.3 and u < 2.4 then return "cap" end
        if v > 1.2 and u > -0.6 then return "belly" end
        if u > -1.6 then return "face" end
        return nil
      end
      if t > -0.6 then return "belly" end
      return nil
    end,
    beak = { rows = { "ab", "c." }, dy = 0, map = { a = "#3e3a44", b = "#2a2630", c = "#201c24" } },
    legs = { xs = { -1, 1 }, c = { "#4e4a54", "#3a3640" } },
    eye = { dx = 0.4, dy = -1.0, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
