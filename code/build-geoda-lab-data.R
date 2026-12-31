library(sf)
library(spdep)
library(jsonlite)

dataset <- function(name, id) {
  path <- file.path("data", paste0(name, ".shp"))
  shape <- st_read(path, quiet = TRUE)
  geometry <- st_geometry(shape)
  points <- st_centroid(st_geometry(st_transform(shape, 5070)))
  bounds <- st_bbox(geometry)
  scale <- min(560 / (bounds$xmax - bounds$xmin),
               370 / (bounds$ymax - bounds$ymin))
  paths <- vapply(geometry, function(feature) {
    polygons <- if (inherits(feature, "POLYGON")) list(feature) else feature
    rings <- unlist(polygons, recursive = FALSE)
    paste(vapply(rings, function(ring) {
      x <- round(20 + (ring[, 1] - bounds$xmin) * scale, 2)
      y <- round(20 + (bounds$ymax - ring[, 2]) * scale, 2)
      paste0("M", paste(paste(x, y, sep = ","), collapse = "L"), "Z")
    }, character(1)), collapse = "")
  }, character(1))
  centers <- st_coordinates(st_transform(points, st_crs(shape)))
  screen <- cbind(20 + (centers[, 1] - bounds$xmin) * scale,
                  20 + (bounds$ymax - centers[, 2]) * scale)
  list(id = id, rows = st_drop_geometry(shape), paths = paths,
       centers = screen, projected = st_coordinates(points),
       queen = unname(lapply(poly2nb(shape, queen = TRUE), identity)),
       rook = unname(lapply(poly2nb(shape, queen = FALSE), identity)))
}

data <- list(columbus = dataset("columbus", "POLYID"),
             police = dataset("police", "FIPSNO"))
writeLines(paste0("window.GeoDaLabData = ", toJSON(data, dataframe = "rows",
                 auto_unbox = FALSE, na = "null"), ";"),
           file.path("fig", "geoda-lab-data.js"), useBytes = TRUE)
