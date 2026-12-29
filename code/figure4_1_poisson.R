library(ggplot2)
library(here)

set.seed(403)
counts <- data.frame(value = rpois(50, lambda = 2))
dir.create(here("figure"), showWarnings = FALSE)

ggsave(
  here("figure", "figure4_1_poisson.pdf"),
  ggplot(counts, aes(x = value)) +
    geom_histogram(binwidth = 1, center = 0, fill = "#b8d4e4", colour = "white") +
    scale_x_continuous(breaks = 0:max(counts$value)) +
    labs(x = "Count", y = "Frequency") +
    theme_minimal(base_size = 12),
  width = 7, height = 4
)
ggsave(here("figure", "figure4_1_poisson.png"), width = 7, height = 4, dpi = 150)
