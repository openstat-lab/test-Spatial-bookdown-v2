library(ggplot2)
library(here)

source(here("code", "chapter4-simulation.R"), local = TRUE)
set.seed(421)
draws <- data.frame(I = sim.moran.rand(5, 5, 1000)$morans)
dir.create(here("figure"), showWarnings = FALSE)

ggsave(
  here("figure", "figure4_2_moran_null.pdf"),
  ggplot(draws, aes(x = I)) +
    geom_density(colour = "#1b6285", linewidth = 0.9) +
    labs(x = "Moran's I", y = "Density") +
    theme_minimal(base_size = 12),
  width = 7, height = 4
)
ggsave(here("figure", "figure4_2_moran_null.png"), width = 7, height = 4, dpi = 150)
