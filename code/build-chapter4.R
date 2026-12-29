# Run from the project root to refresh the static chapter and navigation.
chapter <- "04-monte-carlo-tests"
chapter_file <- paste0(chapter, ".html")
title <- "蒙特卡洛模拟（一）检验统计量"
docs <- "docs"
previous <- "03-spatial-autocorrelation.html"
source_file <- paste0(chapter, ".Rmd")
md_file <- tempfile(fileext = ".md")
knitr::opts_chunk$set(error = FALSE, warning = FALSE, message = FALSE)

read_html <- function(path) paste(readLines(path, encoding = "UTF-8"), collapse = "\n")
write_html <- function(html, path) writeLines(enc2utf8(html), path, useBytes = TRUE)

source_lines <- readLines(source_file, encoding = "UTF-8")
headings <- grep("^#{2,3} .+ \\{#[a-z0-9-]+\\}$", source_lines, value = TRUE)
ids <- sub("^.+ \\{#([^}]+)\\}$", "\\1", headings)
section_titles <- sub("^#{2,3} (.+) \\{#[^}]+\\}$", "\\1", headings)
sections <- startsWith(headings, "## ")
section_numbers <- cumsum(sections)
subsection_numbers <- ave(!sections, section_numbers, FUN = cumsum)
section_labels <- paste0("4.", section_numbers,
                         ifelse(sections, "", paste0(".", subsection_numbers)),
                         " ", section_titles)
links <- paste0('<li><a href="', chapter_file, '#', ids, '">', section_labels, '</a></li>')
nav_sections <- vapply(unique(section_numbers), function(number) {
  entries <- links[section_numbers == number]
  if (length(entries) == 1L) return(entries[1])
  paste0(sub("</li>$", "", entries[1]), '<ol class="subsections">',
         paste(entries[-1], collapse = ""), "</ol></li>")
}, character(1))
nav_entry <- paste0('<div class="toc-chapter"><a href="', chapter_file, '">4 ', title,
                    '</a><details><summary>展开或收起 4 ', title, '</summary><ol>',
                    paste(nav_sections, collapse = ""), '</ol></details></div>')
main_link <- paste0('<a href="', chapter_file, '">', title, ' →</a>')

knitr::knit(source_file, output = md_file, envir = new.env(), quiet = TRUE)
md <- read_html(md_file)
unlink(md_file)
md <- sub("^# .+?\\{#monte-carlo-tests\\}", paste0("# 4 ", title), md, perl = TRUE)
for (i in seq_along(ids)) {
  md <- sub(headings[i], paste0(if (sections[i]) "## " else "### ", section_labels[i]),
            md, fixed = TRUE)
}
figure_ids <- c("ch4-poisson-plot", "ch4-randomisation-plot")
figure_names <- c("figure4_1_poisson", "figure4_2_moran_null")
for (i in seq_along(figure_ids)) {
  id <- paste0("fig:", figure_ids[i])
  label <- paste0("图 4.", i)
  md <- sub(paste0("图 \\@ref(", id, ")"), paste0('<a href="#', id, '">', label, '</a>'),
            md, fixed = TRUE)
  md <- sub(paste0('(<img [^\n]+', figure_names[i], '\\.png[^\n]*>)'),
            paste0('<span id="', id, '"></span>\\1'), md, perl = TRUE)
}
captions <- gregexpr('<p class="caption">', md, fixed = TRUE)
regmatches(md, captions) <- list(paste0('<p class="caption">图 4.', seq_along(figure_ids), '　'))

# Preserve LaTeX and escape its HTML-sensitive characters before publishing.
math <- gregexpr("(?ms)^```.*?^```[ \t]*(?=\n|$)(*SKIP)(*F)|\\$\\$.+?\\$\\$|\\$[^$\n]+\\$", md, perl = TRUE)
formulas <- regmatches(md, math)[[1]]
placeholders <- paste0("CHAPTER4MATH", seq_along(formulas), "END")
regmatches(md, math) <- list(placeholders)
render_inline <- function(text) {
  # Keep generated cross-references as HTML and escape inline code.
  inline <- strsplit(text, "(?<=\x60)|(?=\x60)", perl = TRUE)[[1]]
  in_code <- FALSE
  for (j in seq_along(inline)) {
    if (inline[j] == "\x60") {
      inline[j] <- if (in_code) "</code>" else "<code>"
      in_code <- !in_code
    } else if (in_code) {
      inline[j] <- htmltools::htmlEscape(inline[j])
    }
  }
  paste(inline, collapse = "")
}

render_blocks <- function(text) {
  lines <- strsplit(text, "\n", fixed = TRUE)[[1]]
  blocks <- list()
  i <- 1L
  while (i <= length(lines)) {
    line <- lines[i]
    if (startsWith(line, "\x60\x60\x60")) {
      close <- i + which(lines[seq.int(i + 1L, length(lines))] == "\x60\x60\x60")[1]
      code <- paste(lines[seq.int(i + 1L, close - 1L)], collapse = "\n")
      blocks <- c(blocks, paste0("<pre><code>", htmltools::htmlEscape(code), "</code></pre>"))
      i <- close + 1L
    } else if (!nzchar(trimws(line))) {
      i <- i + 1L
    } else {
      end <- i
      while (end < length(lines) && nzchar(trimws(lines[end + 1L]))) end <- end + 1L
      block <- lines[i:end]
      if (startsWith(line, "### ")) {
        rendered <- paste0("<h3>", substring(line, 5), "</h3>")
      } else if (startsWith(line, "## ")) {
        rendered <- paste0("<h2>", substring(line, 4), "</h2>")
      } else if (startsWith(line, "# ")) {
        rendered <- paste0("<h1>", substring(line, 3), "</h1>")
      } else if (grepl("^\\d+\\. ", line)) {
        items <- vapply(sub("^\\d+\\. ", "", block), render_inline, character(1))
        rendered <- paste0("<ol>", paste0("<li>", items, "</li>", collapse = ""), "</ol>")
      } else if (startsWith(line, "<div")) {
        rendered <- paste(block, collapse = "\n")
      } else {
        rendered <- paste0("<p>", render_inline(paste(block, collapse = "\n")), "</p>")
      }
      blocks <- c(blocks, rendered)
      i <- end + 1L
    }
  }
  paste(unlist(blocks), collapse = "\n")
}
body <- render_blocks(md)
for (i in seq_along(formulas)) {
  formula <- formulas[i]
  if (startsWith(formula, "$$")) {
    formula <- paste0("\\[", substr(formula, 3, nchar(formula) - 2), "\\]")
  } else {
    formula <- paste0("\\(", substr(formula, 2, nchar(formula) - 1), "\\)")
  }
  body <- sub(placeholders[i], htmltools::htmlEscape(formula), body, fixed = TRUE)
}
body <- sub("<h1>", '<h1 id="monte-carlo-tests">', body, fixed = TRUE)
for (i in seq_along(ids)) {
  tag <- if (sections[i]) "h2" else "h3"
  body <- sub(paste0("<", tag, ">", section_labels[i]),
              paste0("<", tag, ' id="', ids[i], '">', section_labels[i]), body, fixed = TRUE)
}

dir.create(file.path(docs, "figure"), showWarnings = FALSE)
assets <- c(paste0(figure_names, ".png"), paste0(figure_names, ".pdf"))
stopifnot(all(file.copy(file.path("figure", assets), file.path(docs, "figure"), overwrite = TRUE)))

pages <- c("index.html", "01-geoda-interface.html", "02-spatial-data-weights.html", previous)
for (page in pages) {
  path <- file.path(docs, page)
  html <- read_html(path)
  old_nav <- paste0('<div class="toc-chapter"><a href="', chapter, '\\.html">.*?</details></div>')
  html <- sub(old_nav, "", html, perl = TRUE)
  if (!grepl(nav_entry, html, fixed = TRUE)) {
    html <- sub("</nav>", paste0(nav_entry, "</nav>"), html, fixed = TRUE)
  }
  if (page == previous && !grepl(main_link, html, fixed = TRUE)) {
    html <- sub('(aria-label="前后章">[^<]*<a[^>]+>[^<]+</a>)(</nav>)',
                paste0("\\1", main_link, "\\2"), html, perl = TRUE)
  }
  write_html(html, path)
}

template <- read_html(file.path(docs, previous))
header <- strsplit(template, '<main class="book-main">', fixed = TRUE)[[1]][1]
header <- sub("<title>[^<]+</title>", paste0("<title>", title, " | 空间计量经济学</title>"),
              header)
header <- gsub(' aria-current="page"', "", header, fixed = TRUE)
header <- gsub(" open>", ">", header, fixed = TRUE)
header <- sub(paste0('href="', chapter_file, '">4'), paste0('href="', chapter_file,
              '" aria-current="page">4'), header, fixed = TRUE)
header <- sub(paste0(title, "</a><details>"), paste0(title, "</a><details open>"),
              header, fixed = TRUE)
pager <- paste0('<nav class="book-pager" aria-label="前后章"><a href="', previous,
                '">← 空间自相关分析</a></nav>')
write_html(paste0(header, '<main class="book-main"><article>', body,
                  '<p><a href="figure/figure4_1_poisson.pdf">下载图 4.1（PDF）</a> · ',
                  '<a href="figure/figure4_2_moran_null.pdf">下载图 4.2（PDF）</a></p>',
                  '</article>', pager, '</main></div></body></html>'),
           file.path(docs, chapter_file))
