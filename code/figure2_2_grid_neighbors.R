library(ggplot2)
library(here)

grid <- expand.grid(x = 1:3, y = 3:1)
grid$id <- seq_len(nrow(grid))
data <- rbind(transform(grid, rule = "Rook", neighbor = id %in% c(2, 4, 6, 8)),
              transform(grid, rule = "Queen", neighbor = id != 5))
data$rule <- factor(data$rule, levels = c("Rook", "Queen"))
data$class <- ifelse(data$id == 5, "Selected", ifelse(data$neighbor, "Neighbor", "Other"))
ggsave(here("figure", "figure2_2_grid_neighbors.pdf"),
       ggplot(data, aes(x, y)) + geom_tile(aes(fill = class), colour = "#465866") +
         geom_text(aes(label = id), size = 5) + facet_wrap(~rule) +
         scale_fill_manual(values = c(Selected = "#f1c464", Neighbor = "#a8cbbb", Other = "white")) +
         coord_equal() + theme_void() + theme(legend.position = "none"),
       width = 7, height = 3.3)
ggsave(here("figure", "figure2_2_grid_neighbors.png"), width = 7, height = 3.3, dpi = 150)
