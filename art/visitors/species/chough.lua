-- Chocard a bec jaune (Pyrrhocorax graculus) : corvide svelte tout noir,
-- lustre ; petite tete ronde ; bec JAUNE court, un peu arque ; oeil sombre
-- sans cercle ; longue queue arrondie depassant les ailes ; pattes ROUGES.
return function(B)
  return {
    name = "Chocard a bec jaune", poses = B.POSES_WIDE,
    geo = {
      body = { 11.0, 14.2, 6.8, 4.5, -14 },
      head = { 15.8, 8.8, 3.4, 3.3 },
      neck = 3.6,
      tail = { -4.8, 0.8, -10, 7.4, 1.7, 2.2 },
      wing = { -1.2, -0.8, 5.6, 2.8, -12, -8.0, 1.8, 1.1 },
      open = { 1, -2.6, 11, 2.9 }, openUp = 128,
    },
    ramps = {
      back = { "#060608", "#15151b", "#202028", "#2d2e3a", "#424656" },
      wing = { "#060608", "#1a1a22", "#272832", "#363948" },
      flight = { "#060608", "#121217", "#1c1c23", "#282932" },
      tail = { "#060608", "#141419", "#1e1e26", "#2a2b35" },
    },
    beak = { rows = { "aaa.", "ccab" }, dy = 0, map = { a = "#ffe04a", b = "#f0c030", c = "#dca420" } },
    legs = { xs = { -1, 2 }, c = { "#e2402a", "#c02e20" }, toes = 1, backToe = true },
    eye = { dx = 0.4, dy = -1.2, map = { H = "#ffffff", E = "#3a2620" } },
  }
end
