-- Sittelle torchepot (Sitta europaea) : grosse tete sans cou, posture
-- horizontale, queue courte ; dessus gris-bleu du front a la queue ; long
-- trait noir du bec a la nuque en passant par l'oeil ; joues et gorge
-- blanches ; dessous orange-chamois, flancs et sous-caudales roux ; long bec
-- en poignard gris sombre ; pattes brun-jaune.
return function(B)
  return {
    name = "Sittelle torchepot",
    geo = {
      body = { 11.6, 15.6, 6.4, 4.4, -8 },
      head = { 16.2, 11.2, 3.9 },
      neck = 4.5,
      tail = { -5.2, 0.0, 4, 3.6, 1.4, 1.4 },
      wing = { -1.2, -1.1, 4.8, 2.4, -6, -6.4, 0.6, 1.0 },
      open = { 1, -2.4, 9, 2.4 },
    },
    ramps = {
      back = { "#26324a", "#5a6e92", "#6e84aa", "#8aa0c4", "#a6bad8" },
      black = { "#121016", "#18161c", "#24222a", "#302e38" },
      white = { "#4e4e56", "#d4d4d8", "#eeeef0", "#ffffff" },
      buff = { "#5a3418", "#d08a4c", "#e6a466", "#f2bc80", "#fad09c" },
      rust = { "#4a2412", "#9a4a22", "#b45c2c", "#c8723c" },
      wing = { "#26324a", "#526688", "#667ca0", "#7e94b8" },
      flight = { "#1e2838", "#3c4a62", "#4c5c78", "#5e6e8c" },
      tail = { "#1e2838", "#46566e", "#566884", "#6a7c98" },
    },
    mat = function(part, x, y, G)
      if part == "tail" then
        local u, v = G.tl(x, y)
        if u > 2.4 then return "black" end
        return nil
      end
      if part ~= "head" and part ~= "body" then return nil end
      local u, v = G.hl(x, y)
      local s, t = G.bl(x, y)
      if part == "head" then
        if v >= -1.4 and v < -0.2 then return "black" end
        if v < -1.4 then return nil end
        return "white"
      end
      if v >= -1.4 and v < -0.2 and u > -5 then return "black" end
      if v < -1.4 then return nil end
      if u > -1.2 and v < 3.6 then return "white" end
      if t > 1.6 and s < -1.5 then return "rust" end
      if t > -0.4 then return "buff" end
      return nil
    end,
    beak = { rows = { "aaab", "cc.." }, dy = -1, edgeDy = -1, map = { a = "#4a4652", b = "#5e5a66", c = "#2e2a34" } },
    legs = { xs = { -1, 1 }, c = { "#a8885a", "#86683e" } },
    eye = { dx = 0.6, dy = -1.4, map = { H = "#ffffff", E = "#0c0a10" } },
  }
end
