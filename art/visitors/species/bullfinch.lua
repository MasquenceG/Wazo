-- Bouvreuil pivoine (Pyrrhula pyrrhula), male : rond et trapu, sans cou ;
-- calotte noire du front a la nuque, qui entoure le bec et le menton ; joues,
-- poitrine et ventre rose-rouge, bas-ventre blanc ; dos gris ; ailes noires a
-- large barre gris pale ; queue noire ; bec noir tres court et epais ; pattes
-- brunes.
return function(B)
  return {
    name = "Bouvreuil pivoine",
    geo = {
      body = { 11, 15.3, 6.2, 4.9, -14 },
      head = { 15.8, 9.9, 4.1 },
      neck = 4.2,
      tail = { -4.6, 1.0, -10, 5.4, 1.4, 1.6 },
      wing = { -1.1, -0.9, 4.8, 2.5, -12, -6.6, 2.0, 1.0 },
      open = { 1, -2.6, 9, 2.5 },
      barV = 0.2,
    },
    ramps = {
      back = { "#2e2e38", "#7a7a86", "#94949e", "#acacb6", "#c0c0c8" },
      black = { "#0e0c12", "#16141a", "#201e26", "#2a2832", "#3a3844" },
      rose = { "#5a1e26", "#c4485a", "#de6070", "#ee7e88", "#f8a0a6" },
      white = { "#4e4c56", "#d8d6dc", "#f0eff2", "#ffffff" },
      wing = { "#0e0c12", "#1a1820", "#26242c", "#34323c" },
      wingbar = { "#4e4c56", "#b8b6c0", "#d4d2da", "#e8e6ec" },
      flight = { "#0e0c12", "#16141a", "#201e26", "#2c2a32" },
      tail = { "#0e0c12", "#16141a", "#201e26", "#2c2a32" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local z, u, v = G.wz(x, y)
        if z == "bar" or (z == "cov" and v > -0.6 and u > -1.6) then return "wingbar" end
        return "wing"
      end
      if part == "open" or part == "far" then
        local a, p = G.ol(x, y)
        if a > 0.3 and a < 0.48 then return "wingbar" end
        return "wing"
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v < -0.7 then return "black" end
        if u > 2.2 and v < 1.4 then return "black" end -- autour du bec
        if u > 1.4 and v > 0.4 and v < 2.2 then return "black" end -- menton
        return "rose"
      end
      if t > 2.0 and s < -1.4 then return "white" end
      if t > -0.7 then return "rose" end
      return nil
    end,
    beak = { rows = { "ab", "cc" }, dy = -1, map = { a = "#3a3640", b = "#24202a", c = "#16141a" } },
    legs = { xs = { -1, 1 }, c = { "#7a5e54", "#5e463e" } },
    eye = { dx = 0.6, dy = -1.6, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
