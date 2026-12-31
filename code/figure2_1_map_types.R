library(sf)
library(ggplot2)
library(here)
library(patchwork)

counties <- st_read(here("data", "police.shp"), quiet = TRUE)
counties <- st_transform(counties, 5070)
stations <- data.frame(lon = c(-90.19, -89.97, -88.87),
                       lat = c(32.30, 34.37, 30.41))
stations <- st_as_sf(stations, coords = c("lon", "lat"), crs = 4326) |>
  st_transform(5070)
bounds <- st_bbox(counties)
frame <- coord_sf(xlim = bounds[c("xmin", "xmax")],
                  ylim = bounds[c("ymin", "ymax")])
base <- ggplot() + frame + theme_void() +
  theme(plot.title = element_text(hjust = .5))
areas <- geom_sf(data = counties, fill = "#e8eeef", colour = "#587482", linewidth = .25)
points <- geom_sf(data = stations, colour = "#ad572c", size = 2.8)
dir.create(here("figure"), showWarnings = FALSE)
ggsave(here("figure", "figure2_1_map_types.pdf"),
       (base + areas + labs(title = "A  Areas")) |
       (base + points + labs(title = "B  Points")) |
       (base + areas + points + labs(title = "C  Overlay")),
       width = 8, height = 4)
ggsave(here("figure", "figure2_1_map_types.png"), width = 8, height = 4, dpi = 150)
