library(ggplot2)
library(here)

data <- expand.grid(x = 1:4, y = 1:4, panel = c("Positive", "Negative"))
data$value <- with(data, ifelse(panel == "Positive", x <= 2, (x + y) %% 2 == 0))
data$panel <- factor(data$panel, levels = c("Positive", "Negative"))
ggsave(here("figure", "figure3_2_autocorrelation.pdf"),
       ggplot(data, aes(x, y)) + geom_tile(aes(fill = value), colour = "white", linewidth = .7) +
         geom_text(aes(label = ifelse(value, "H", "L"))) + facet_wrap(~panel) +
         scale_fill_manual(values = c("FALSE" = "#e4ecec", "TRUE" = "#eab878")) +
         coord_equal() + theme_void() + theme(legend.position = "none"),
       width = 7, height = 3.4)
ggsave(here("figure", "figure3_2_autocorrelation.png"), width = 7, height = 3.4, dpi = 150)
