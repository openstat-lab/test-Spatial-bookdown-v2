library(ggplot2)
library(patchwork)

county <- sf::st_read(here::here("data", "police.shp"), quiet = TRUE)

# Put text in a blank panel.
card <- function(title, label) {
  ggplot() +
    annotate("text", x = 0, y = 1, label = label, hjust = 0, vjust = 1) +
    xlim(0, 1) + ylim(0, 1) +
    labs(title = title) + theme_void()
}

# Plot the first county. The other panels use the file values checked below the figure.
shp <- ggplot(county[1, ]) +
  geom_sf(fill = "#c3ddd2", colour = "#176b6b") +
  labs(title = "SHP | County boundary", subtitle = "Alcorn · FIPS 28003") +
  theme_void()
shx <- card("SHX | Index", "Offset: 100 bytes\nLength: 208 bytes")
dbf <- card("DBF | Attributes", "FIPS: 28003\nNAME: Alcorn\nSTATE_NAME: Mississippi")
prj <- card("PRJ | Coordinate reference", "GCS_WGS_1984\nUnit: Degree")

ggsave(here::here("figure", "figure2_3_shapefile_anatomy.pdf"),
       (shp | shx) / (dbf | prj), width = 9, height = 6)
ggsave(here::here("figure", "figure2_3_shapefile_anatomy.png"),
       width = 9, height = 6, dpi = 150)
