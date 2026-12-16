-- Tarin des aulnes (Spinus spinus), male : petit fringille jaune-vert ;
-- calotte noire et petite bavette noire au menton ; face et poitrine jaune
-- citron ; ventre blanchatre, flancs stries ; dos vert strie ; ailes noires a
-- larges barres jaunes ; queue noire aux cotes jaunes, echancree ; bec fin
-- pointu couleur corne ; pattes brunes.
return function(B)
  local floor = math.floor
  return {
    name = "Tarin des aulnes",
    geo = {
      body = { 11.6, 16.0, 5.4, 4.1, -16 },
      head = { 15.6, 11.2, 3.6 },
      neck = 3,
      tail = { -4.0, 1.0, -8, 5.0, 1.2, 1.5, 1.0 },
      wing = { -0.9, -0.7, 4.2, 2.2, -12, -5.8, 1.6, 0.9 },
      open = { 1, -2.3, 8.4, 2.3 },
      barV = -0.4,
    },
    ramps = {
      back = { "#2a3416", "#6e7e2a", "#86983a", "#a0b04c", "#b6c464" },
      streak = { "#2a3416", "#3e4a1e", "#4a5824", "#56662a" },
      yellow = { "#5a5010", "#d8c41e", "#eedc34", "#faec5a", "#fff68a" },
      belly = { "#4a4a36", "#d8d8c0", "#eeeed8", "#fafae8" },
      black = { "#0e0e0c", "#161612", "#20201a", "#2c2c24" },
      wing = { "#0e0e0c", "#1c1e16", "#282a20", "#34362a" },
      wingbar = { "#5a5010", "#e0cc24", "#f2e038", "#fcee60" },
      flight = { "#0e0e0c", "#181a12", "#22241a", "#2e3024" },
      tail = { "#0e0e0c", "#1c1e16", "#282a20", "#34362a" },
    },
    mat = function(part, x, y, G)
      local ix, iy = floor(x), floor(y)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "bar" then return "wingbar" end
        if z == "flight" and v > 1.2 and u > -2.4 then return "wingbar" end
        if z == "cov" then return "back" end
        return nil
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.28 and a < 0.48 then return "wingbar" end
        return nil
      end
      if part == "tail" then
        local u, v = G.tl(x, y)
        if u < 2 and v > 0.3 then return "yellow" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v < -1.3 then return "black" end
        if u > 1.0 and v > 1.6 then return "black" end -- bavette
        if u < -1.8 and v < 1.2 then return nil end -- nuque verte
        return "yellow"
      end
      if t > 1.2 and s < 1.6 then
        if s < -0.6 and (ix * 2 + iy) % 4 == 0 then return "streak" end
        return "belly"
      end
      if t > -0.6 then return "yellow" end
      if (ix * 3 + iy) % 5 == 0 then return "streak" end
      return nil
    end,
    beak = { rows = { "aab", "cc." }, dy = 0, map = { a = "#c8b8a0", b = "#a89880", c = "#8a7a66" } },
    legs = { xs = { -1, 1 }, c = { "#7a6250", "#5e4a3c" } },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
