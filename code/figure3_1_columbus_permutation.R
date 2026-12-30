library(spdep)
library(ggplot2)
library(here)

data(columbus, package = "spdep")
colqueen <- nb2listw(col.gal.nb, style = "W")
set.seed(123456)
test <- moran.mc(columbus$CRIME, colqueen, nsim = 99)
reference <- data.frame(I = head(test$res, -1L))

dir.create(here("figure"), showWarnings = FALSE)
ggsave(
  here("figure", "figure3_1_columbus_permutation.pdf"),
  ggplot(reference, aes(I)) +
    geom_histogram(aes(y = after_stat(density)), bins = 12,
                   fill = "#dbe6ee", colour = "white") +
    geom_density(colour = "#475569", linewidth = 0.8) +
    geom_vline(xintercept = unname(test$statistic), colour = "#1d4e72",
               linewidth = 0.9) +
    labs(x = "Moran's I", y = "Density") +
    theme_minimal(base_size = 12),
  width = 7, height = 4.4
)
ggsave(here("figure", "figure3_1_columbus_permutation.png"),
       width = 7, height = 4.4, dpi = 150)
